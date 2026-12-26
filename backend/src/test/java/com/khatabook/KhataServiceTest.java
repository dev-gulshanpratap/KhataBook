package com.khatabook;

import com.khatabook.model.Customer;
import com.khatabook.model.Transaction;
import com.khatabook.repository.FileHandler;
import com.khatabook.service.KhataService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.junit.jupiter.api.Assertions.*;

class KhataServiceTest {

    @TempDir
    Path tempDir;

    @Test
    void addsCustomersAndRejectsDuplicatePhone() {
        KhataService service = new KhataService(new FileHandler(tempDir.toString()));

        Map<String, Object> first = service.addCustomer("Aarav Sharma", "9876543210", "Varanasi");
        assertEquals(true, first.get("success"));

        Map<String, Object> duplicate = service.addCustomer("Rohit Verma", "9876543210", "Delhi");
        assertEquals(false, duplicate.get("success"));
        assertEquals("CONFLICT", duplicate.get("errorCode"));

        // Normalized country-code and leading-zero variants also caught as duplicates
        assertEquals(false, service.addCustomer("Amit", "+91 98765 43210", "Delhi").get("success"));
        assertEquals(false, service.addCustomer("Amit", "09876543210", "Delhi").get("success"));
        assertEquals(1, service.getAllCustomers().size());

        Map<String, Object> blankName = service.addCustomer("   ", "9999999999", "Pune");
        assertEquals(false, blankName.get("success"));

        Map<String, Object> nullFields = service.addCustomer("Sita", null, null);
        assertEquals(true, nullFields.get("success"));

        Map<String, Object> badPhone = service.addCustomer("Bad Phone", "abc-123", "Jaipur");
        assertEquals(false, badPhone.get("success"));
    }

    @Test
    void updatesAndDeletesCustomersAndTransactionsSafely() {
        KhataService service = new KhataService(new FileHandler(tempDir.toString()));
        Customer c1 = (Customer) service.addCustomer("Meera", "9111111111", "Lucknow").get("customer");
        Customer c2 = (Customer) service.addCustomer("Dev", "9222222222", "Noida").get("customer");

        // Updating self keeping same phone works; stealing another customer's phone fails
        assertEquals(true, service.updateCustomer(c1.getId(), "Meera Joshi", "9111111111", "Kanpur").get("success"));
        assertEquals(false, service.updateCustomer(c1.getId(), "Meera Joshi", "9222222222", "Kanpur").get("success"));
        assertEquals("NOT_FOUND", service.updateCustomer(999, "Ghost", "", "").get("errorCode"));

        Transaction t1 = (Transaction) service.addTransaction(c1.getId(), "CREDIT", 1000, "Order 1", "UPI").get("transaction");
        Transaction t2 = (Transaction) service.addTransaction(c1.getId(), "DEBIT", 300, "Advance", "CASH").get("transaction");
        assertEquals(700.0, service.getBalance(c1.getId()), 0.001);

        // Update transaction amount and payment mode
        Map<String, Object> upd = service.updateTransaction(t2.getTransactionId(), null, null, 450.0, "Updated cash", "BANK");
        assertEquals(true, upd.get("success"));
        assertEquals(550.0, (double) upd.get("balance"), 0.001);
        assertEquals("BANK", service.getTransactionById(t2.getTransactionId()).getPaymentMode());

        // Delete transaction recalculates balance
        Map<String, Object> del = service.deleteTransaction(t1.getTransactionId());
        assertEquals(true, del.get("success"));
        assertEquals(-450.0, (double) del.get("balance"), 0.001);
        assertEquals("NOT_FOUND", service.deleteTransaction(999).get("errorCode"));

        // Re-check c2 unaffected
        assertEquals(0.0, service.getBalance(c2.getId()), 0.001);
    }

    @Test
    void recordsCreditAndDebitTransactionsAndComputesLedgerSummary() {
        KhataService service = new KhataService(new FileHandler(tempDir.toString()));
        Customer c1 = (Customer) service.addCustomer("Neha Gupta", "9811111111", "Lucknow").get("customer");
        Customer c2 = (Customer) service.addCustomer("Karan Singh", "9822222222", "Phagwara").get("customer");

        Map<String, Object> crRes = service.addTransaction(c1.getId(), "CREDIT", 1200.0, "Invoice #101", "UPI");
        assertEquals(true, crRes.get("success"));
        assertEquals(1200.0, (double) crRes.get("balance"), 0.001);

        Map<String, Object> drRes = service.addTransaction(c1.getId(), "DEBIT", 450.0, "Partial payment", "CASH");
        assertEquals(true, drRes.get("success"));
        assertEquals(750.0, (double) drRes.get("balance"), 0.001);

        service.addTransaction(c2.getId(), "DEBIT", 200.0, "Advance");

        Map<String, Object> ledger = service.getCustomerLedger(c1.getId());
        assertEquals(1200.0, (double) ledger.get("totalCredit"), 0.001);
        assertEquals(450.0, (double) ledger.get("totalDebit"), 0.001);
        assertEquals(750.0, (double) ledger.get("netBalance"), 0.001);

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> entries = (List<Map<String, Object>>) ledger.get("entries");
        assertEquals(2, entries.size());
        assertEquals(1200.0, (double) entries.get(0).get("runningBalance"), 0.001);
        assertEquals(750.0, (double) entries.get(1).get("runningBalance"), 0.001);

        Map<String, Object> summary = service.getSummary();
        assertEquals(2, summary.get("totalCustomers"));
        assertEquals(3, summary.get("totalTransactions"));
        assertEquals(750.0, (double) summary.get("totalToCollect"), 0.001);
        assertEquals(200.0, (double) summary.get("totalToPay"), 0.001);
        assertEquals(550.0, (double) summary.get("netPosition"), 0.001);
        assertEquals(1200.0, (double) summary.get("totalCreditVolume"), 0.001);
        assertEquals(650.0, (double) summary.get("totalDebitVolume"), 0.001);
        assertNotNull(summary.get("monthlyTrend"));
        assertNotNull(summary.get("paymentModeBreakdown"));
    }

    @Test
    void handlesFloatingPointPrecisionAndRejectsInvalidAmounts() {
        KhataService service = new KhataService(new FileHandler(tempDir.toString()));
        Customer c = (Customer) service.addCustomer("Precision", "9833333333", "Delhi").get("customer");

        assertEquals(false, service.addTransaction(c.getId(), "CREDIT", Double.NaN, "NaN").get("success"));
        assertEquals(false, service.addTransaction(c.getId(), "CREDIT", Double.POSITIVE_INFINITY, "Inf").get("success"));
        assertEquals(false, service.addTransaction(c.getId(), "CREDIT", 0, "Zero").get("success"));
        assertEquals(false, service.addTransaction(c.getId(), "CREDIT", -10, "Neg").get("success"));
        assertEquals(false, service.addTransaction(c.getId(), "CREDIT", 10, "BadMode", "CRYPTO").get("success"));

        service.addTransaction(c.getId(), "CREDIT", 0.1, "Part 1");
        service.addTransaction(c.getId(), "CREDIT", 0.2, "Part 2");
        assertEquals(0.3, service.getBalance(c.getId()), 0.0);
    }

    @Test
    void safelyPersistsCommasQuotesNewlinesAndUnicode() {
        String dir = tempDir.toString();
        KhataService first = new KhataService(new FileHandler(dir));
        Customer c = (Customer) first.addCustomer(
            "Sharma, \"Ramesh\"\nJr", "9844444444", "Shop #4, Varanasi, UP"
        ).get("customer");
        first.addTransaction(c.getId(), "CREDIT", 1500.50, "Rice, Dal, \"Ghee\"\nBag", "UPI");

        KhataService reloaded = new KhataService(new FileHandler(dir));
        assertEquals(1, reloaded.getAllCustomers().size());
        Customer rc = reloaded.getAllCustomers().get(0);
        assertEquals("Sharma, \"Ramesh\" Jr", rc.getName());
        assertEquals("Shop #4, Varanasi, UP", rc.getAddress());

        Transaction rt = reloaded.getAllTransactions().get(0);
        assertEquals("Rice, Dal, \"Ghee\" Bag", rt.getDescription());
        assertEquals("UPI", rt.getPaymentMode());
        assertEquals(1500.50, rt.getAmount(), 0.001);

        // Search also matches address
        assertEquals(1, reloaded.searchCustomers("varanasi").size());
    }

    @Test
    void recoversFromLegacyFilesAndMissingCounters() throws Exception {
        Files.writeString(tempDir.resolve("customers.txt"),
            "# Legacy header\n5,Legacy User,9855555555,Delhi\n", StandardCharsets.UTF_8);
        Files.writeString(tempDir.resolve("transactions.txt"),
            "# Legacy header\n9,5,CREDIT,250.0,Old bill,10-05-2026 14:10\n", StandardCharsets.UTF_8);
        // Intentionally omit counters.txt

        KhataService service = new KhataService(new FileHandler(tempDir.toString()));
        assertEquals(1, service.getAllCustomers().size());
        assertEquals(1, service.getAllTransactions().size());
        assertEquals("", service.getAllTransactions().get(0).getPaymentMode());

        Customer next = (Customer) service.addCustomer("New User", "9866666666", "Mumbai").get("customer");
        assertEquals(6, next.getId());
        Transaction nextTxn = (Transaction) service.addTransaction(next.getId(), "CREDIT", 100, "New bill").get("transaction");
        assertEquals(10, nextTxn.getTransactionId());
    }

    @Test
    void handlesUtf8BomInPersistedFiles() throws Exception {
        Files.writeString(tempDir.resolve("customers.txt"),
            "\uFEFF# Header\n1,BOM User,9812345678,Jaipur\n", StandardCharsets.UTF_8);
        Files.writeString(tempDir.resolve("counters.txt"),
            "\uFEFF2\n1\n", StandardCharsets.UTF_8);

        KhataService service = new KhataService(new FileHandler(tempDir.toString()));
        assertEquals(1, service.getAllCustomers().size());
        assertEquals("BOM User", service.getAllCustomers().get(0).getName());
        Customer next = (Customer) service.addCustomer("Second", "9812345679", "Kota").get("customer");
        assertEquals(2, next.getId());
    }

    @Test
    void neutralizesCsvFormulaInjectionOnExport() {
        KhataService service = new KhataService(new FileHandler(tempDir.toString()));
        Customer c = (Customer) service.addCustomer("=cmd|' /C calc'!A0", "9877777777", "+ADDR").get("customer");
        service.addTransaction(c.getId(), "CREDIT", 100, "@SUM(1+1)", "CASH");

        String csv = service.exportTransactionsCsv(null, null, null, null);
        assertTrue(csv.contains("'=cmd"));
        assertTrue(csv.contains("'@SUM(1+1)"));
    }

    @Test
    void supportsConcurrentTransactionsWithoutLosingWrites() throws Exception {
        KhataService service = new KhataService(new FileHandler(tempDir.toString()));
        Customer c = (Customer) service.addCustomer("Concurrent", "9888888888", "Pune").get("customer");

        int count = 40;
        ExecutorService pool = Executors.newFixedThreadPool(8);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Map<String, Object>>> futures = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            int idx = i;
            futures.add(pool.submit(() -> {
                start.await();
                return service.addTransaction(c.getId(), "CREDIT", 10.0, "Txn " + idx, "CASH");
            }));
        }
        start.countDown();
        for (Future<Map<String, Object>> f : futures) {
            assertEquals(true, f.get().get("success"));
        }
        pool.shutdown();

        assertEquals(count, service.getAllTransactions().size());
        assertEquals(400.0, service.getBalance(c.getId()), 0.001);

        KhataService reloaded = new KhataService(new FileHandler(tempDir.toString()));
        assertEquals(count, reloaded.getAllTransactions().size());
        assertEquals(400.0, reloaded.getBalance(c.getId()), 0.001);
    }

    @Test
    void persistsAndReloadsStateAcrossServiceInstances() {
        String dir = tempDir.toString();
        KhataService first = new KhataService(new FileHandler(dir));
        Customer c = (Customer) first.addCustomer("Vikram Rao", "9800000001", "Noida").get("customer");
        first.addTransaction(c.getId(), "CREDIT", 500.0, "Goods");

        KhataService reloaded = new KhataService(new FileHandler(dir));
        assertEquals(1, reloaded.getAllCustomers().size());
        assertEquals(1, reloaded.getAllTransactions().size());
        assertEquals(500.0, reloaded.getBalance(c.getId()), 0.001);

        List<Customer> matches = reloaded.searchCustomers("vikram");
        assertEquals(1, matches.size());

        Map<String, Object> deleted = reloaded.deleteCustomer(c.getId());
        assertEquals(true, deleted.get("success"));
        assertTrue(reloaded.getAllCustomers().isEmpty());
        assertTrue(reloaded.getAllTransactions().isEmpty());
    }
}
