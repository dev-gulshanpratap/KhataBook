package com.khatabook;

import com.khatabook.model.Customer;
import com.khatabook.repository.FileHandler;
import com.khatabook.service.KhataService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Path;
import java.util.List;
import java.util.Map;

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
        assertEquals(1, service.getAllCustomers().size());

        Map<String, Object> blankName = service.addCustomer("   ", "9999999999", "Pune");
        assertEquals(false, blankName.get("success"));
    }

    @Test
    void recordsCreditAndDebitTransactionsAndComputesLedgerSummary() {
        KhataService service = new KhataService(new FileHandler(tempDir.toString()));
        Customer c1 = (Customer) service.addCustomer("Neha Gupta", "9811111111", "Lucknow").get("customer");
        Customer c2 = (Customer) service.addCustomer("Karan Singh", "9822222222", "Phagwara").get("customer");

        Map<String, Object> crRes = service.addTransaction(c1.getId(), "CREDIT", 1200.0, "Invoice #101");
        assertEquals(true, crRes.get("success"));
        assertEquals(1200.0, (double) crRes.get("balance"), 0.001);

        Map<String, Object> drRes = service.addTransaction(c1.getId(), "DEBIT", 450.0, "Partial payment");
        assertEquals(true, drRes.get("success"));
        assertEquals(750.0, (double) drRes.get("balance"), 0.001);

        // Second customer owes nothing but receives debit
        service.addTransaction(c2.getId(), "DEBIT", 200.0, "Advance");

        Map<String, Object> ledger = service.getCustomerLedger(c1.getId());
        assertEquals(1200.0, (double) ledger.get("totalCredit"), 0.001);
        assertEquals(450.0, (double) ledger.get("totalDebit"), 0.001);
        assertEquals(750.0, (double) ledger.get("netBalance"), 0.001);

        Map<String, Object> summary = service.getSummary();
        assertEquals(2, summary.get("totalCustomers"));
        assertEquals(3, summary.get("totalTransactions"));
        assertEquals(750.0, (double) summary.get("totalToCollect"), 0.001);
        assertEquals(200.0, (double) summary.get("totalToPay"), 0.001);
        assertEquals(550.0, (double) summary.get("netPosition"), 0.001);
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
