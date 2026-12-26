package com.khatabook.service;

import com.khatabook.model.Customer;
import com.khatabook.model.Transaction;
import com.khatabook.repository.FileHandler;
import com.khatabook.util.CsvUtils;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;

@Service
public class KhataService {

    private static final BigDecimal MAX_AMOUNT = new BigDecimal("100000000000");
    private static final Set<String> ALLOWED_PAYMENT_MODES =
        Set.of("CASH", "UPI", "BANK", "CARD", "CHEQUE", "OTHER");
    private static final DateTimeFormatter MONTH_LABEL_FMT =
        DateTimeFormatter.ofPattern("MMM yyyy", Locale.ENGLISH);

    private final FileHandler fileHandler;
    private final List<Customer> customers;
    private final List<Transaction> transactions;
    private int custIdCounter;
    private int txnIdCounter;

    public KhataService(FileHandler fileHandler) {
        this.fileHandler = fileHandler;
        this.customers = new ArrayList<>(fileHandler.loadCustomers());
        this.transactions = new ArrayList<>(fileHandler.loadTransactions());
        int[] counters = fileHandler.loadCounters();

        int maxCustId = this.customers.stream().mapToInt(Customer::getId).max().orElse(0);
        int maxTxnId = this.transactions.stream().mapToInt(Transaction::getTransactionId).max().orElse(0);
        this.custIdCounter = Math.max(counters[0], maxCustId + 1);
        this.txnIdCounter = Math.max(counters[1], maxTxnId + 1);

        if (this.custIdCounter != counters[0] || this.txnIdCounter != counters[1]) {
            fileHandler.saveCounters(this.custIdCounter, this.txnIdCounter);
        }

        System.out.println("Loaded " + customers.size() + " customers, "
            + transactions.size() + " transactions.");
    }

    // ══════════════════════════════════════════════
    //  CUSTOMER OPERATIONS
    // ══════════════════════════════════════════════

    public synchronized List<Customer> getAllCustomers() {
        return List.copyOf(customers);
    }

    public synchronized Customer getCustomerById(int id) {
        return customers.stream()
            .filter(c -> c.getId() == id)
            .findFirst()
            .orElse(null);
    }

    public synchronized Map<String, Object> addCustomer(String name, String phone, String address) {
        String cleanName = CsvUtils.sanitizeText(name);
        String cleanPhone = CsvUtils.sanitizeText(phone);
        String cleanAddress = CsvUtils.sanitizeText(address);

        if (cleanName.isEmpty()) {
            return error("Name cannot be empty.", "BAD_REQUEST");
        }
        if (cleanName.length() > 120) {
            return error("Name must be 120 characters or fewer.", "BAD_REQUEST");
        }
        String phoneErr = validatePhone(cleanPhone);
        if (phoneErr != null) {
            return error(phoneErr, "BAD_REQUEST");
        }
        if (isDuplicatePhone(cleanPhone, -1)) {
            return error("Phone number already registered.", "CONFLICT");
        }

        Customer c = new Customer(custIdCounter, cleanName, cleanPhone, cleanAddress);
        int prevCounter = custIdCounter;
        customers.add(c);
        custIdCounter++;
        try {
            fileHandler.saveCustomers(customers);
            fileHandler.saveCounters(custIdCounter, txnIdCounter);
        } catch (RuntimeException e) {
            customers.remove(c);
            custIdCounter = prevCounter;
            throw e;
        }

        return success("Customer added successfully.", Map.of("customer", c));
    }

    public synchronized Map<String, Object> updateCustomer(int id, String name, String phone, String address) {
        Customer existing = getCustomerById(id);
        if (existing == null) {
            return error("Customer not found.", "NOT_FOUND");
        }

        String cleanName = name != null ? CsvUtils.sanitizeText(name) : existing.getName();
        String cleanPhone = phone != null ? CsvUtils.sanitizeText(phone) : existing.getPhone();
        String cleanAddress = address != null ? CsvUtils.sanitizeText(address) : existing.getAddress();

        if (cleanName.isEmpty()) {
            return error("Name cannot be empty.", "BAD_REQUEST");
        }
        if (cleanName.length() > 120) {
            return error("Name must be 120 characters or fewer.", "BAD_REQUEST");
        }
        String phoneErr = validatePhone(cleanPhone);
        if (phoneErr != null) {
            return error(phoneErr, "BAD_REQUEST");
        }
        if (isDuplicatePhone(cleanPhone, id)) {
            return error("Phone number already registered.", "CONFLICT");
        }

        String prevName = existing.getName();
        String prevPhone = existing.getPhone();
        String prevAddress = existing.getAddress();

        existing.setName(cleanName);
        existing.setPhone(cleanPhone);
        existing.setAddress(cleanAddress);

        try {
            fileHandler.saveCustomers(customers);
        } catch (RuntimeException e) {
            existing.setName(prevName);
            existing.setPhone(prevPhone);
            existing.setAddress(prevAddress);
            throw e;
        }

        return success("Customer updated successfully.", Map.of("customer", existing));
    }

    public synchronized Map<String, Object> deleteCustomer(int id) {
        Customer c = getCustomerById(id);
        if (c == null) {
            return error("Customer not found.", "NOT_FOUND");
        }

        List<Customer> prevCustomers = new ArrayList<>(customers);
        List<Transaction> prevTransactions = new ArrayList<>(transactions);

        customers.removeIf(x -> x.getId() == id);
        transactions.removeIf(t -> t.getCustomerId() == id);

        try {
            fileHandler.saveCustomers(customers);
            fileHandler.saveTransactions(transactions);
        } catch (RuntimeException e) {
            customers.clear();
            customers.addAll(prevCustomers);
            transactions.clear();
            transactions.addAll(prevTransactions);
            throw e;
        }

        return success("Customer deleted.", null);
    }

    public synchronized List<Customer> searchCustomers(String query) {
        String q = CsvUtils.sanitizeText(query).toLowerCase(Locale.ROOT);
        if (q.isEmpty()) {
            return List.copyOf(customers);
        }
        String qDigits = extractDigits(q);
        return customers.stream()
            .filter(c -> c.getName().toLowerCase(Locale.ROOT).contains(q)
                || c.getPhone().toLowerCase(Locale.ROOT).contains(q)
                || (!qDigits.isEmpty() && extractDigits(c.getPhone()).contains(qDigits))
                || c.getAddress().toLowerCase(Locale.ROOT).contains(q))
            .collect(Collectors.toList());
    }

    // ══════════════════════════════════════════════
    //  TRANSACTION OPERATIONS
    // ══════════════════════════════════════════════

    public synchronized List<Transaction> getAllTransactions() {
        return List.copyOf(transactions);
    }

    public synchronized Transaction getTransactionById(int txnId) {
        return transactions.stream()
            .filter(t -> t.getTransactionId() == txnId)
            .findFirst()
            .orElse(null);
    }

    public synchronized List<Transaction> getTransactionsByCustomer(int customerId) {
        return transactions.stream()
            .filter(t -> t.getCustomerId() == customerId)
            .collect(Collectors.toList());
    }

    public synchronized List<Transaction> getTransactionsFiltered(
            Integer customerId, String type, String paymentMode, String query) {
        String typeFilter = CsvUtils.sanitizeText(type).toUpperCase(Locale.ROOT);
        String modeFilter = CsvUtils.sanitizeText(paymentMode).toUpperCase(Locale.ROOT);
        String q = CsvUtils.sanitizeText(query).toLowerCase(Locale.ROOT);

        Map<Integer, String> custNames = customers.stream()
            .collect(Collectors.toMap(Customer::getId, Customer::getName));

        return transactions.stream()
            .filter(t -> customerId == null || t.getCustomerId() == customerId)
            .filter(t -> typeFilter.isEmpty() || "ALL".equals(typeFilter) || t.getType().name().equals(typeFilter))
            .filter(t -> {
                if (modeFilter.isEmpty() || "ALL".equals(modeFilter)) return true;
                if ("UNSPECIFIED".equals(modeFilter)) return t.getPaymentMode().isEmpty();
                return t.getPaymentMode().equals(modeFilter);
            })
            .filter(t -> {
                if (q.isEmpty()) return true;
                String name = custNames.getOrDefault(t.getCustomerId(), "").toLowerCase(Locale.ROOT);
                String desc = (t.getDescription() == null ? "" : t.getDescription()).toLowerCase(Locale.ROOT);
                String date = (t.getDate() == null ? "" : t.getDate()).toLowerCase(Locale.ROOT);
                String mode = t.getPaymentMode().toLowerCase(Locale.ROOT);
                return name.contains(q) || desc.contains(q) || date.contains(q) || mode.contains(q);
            })
            .collect(Collectors.toList());
    }

    public synchronized Map<String, Object> addTransaction(
            int customerId, String type, double amount, String description) {
        return addTransaction(customerId, type, amount, description, "");
    }

    public synchronized Map<String, Object> addTransaction(
            int customerId, String type, double amount, String description, String paymentMode) {

        Customer c = getCustomerById(customerId);
        if (c == null) {
            return error("Customer not found.", "NOT_FOUND");
        }

        BigDecimal roundedAmount = validateAndRoundAmount(amount);
        if (roundedAmount == null) {
            return error("Amount must be a finite number greater than zero (max 100,000,000,000).", "BAD_REQUEST");
        }

        Transaction.Type txnType = parseType(type);
        if (txnType == null) {
            return error("Type must be CREDIT or DEBIT.", "BAD_REQUEST");
        }

        String cleanMode = normalizePaymentMode(paymentMode);
        if (cleanMode == null) {
            return error("Invalid payment mode. Allowed: CASH, UPI, BANK, CARD, CHEQUE, OTHER.", "BAD_REQUEST");
        }

        String cleanDesc = CsvUtils.sanitizeText(description);
        if (cleanDesc.isEmpty()) {
            cleanDesc = (txnType == Transaction.Type.CREDIT) ? "Udhaar" : "Jamah";
        }
        if (cleanDesc.length() > 240) {
            return error("Description must be 240 characters or fewer.", "BAD_REQUEST");
        }

        Transaction txn = new Transaction(
            txnIdCounter, customerId, txnType, roundedAmount.doubleValue(), cleanDesc
        );
        txn.setPaymentMode(cleanMode);

        int prevCounter = txnIdCounter;
        transactions.add(txn);
        txnIdCounter++;
        try {
            fileHandler.saveTransactions(transactions);
            fileHandler.saveCounters(custIdCounter, txnIdCounter);
        } catch (RuntimeException e) {
            transactions.remove(txn);
            txnIdCounter = prevCounter;
            throw e;
        }

        double balance = getBalance(customerId);
        return success("Transaction recorded.", Map.of(
            "transaction", txn,
            "balance", balance
        ));
    }

    public synchronized Map<String, Object> updateTransaction(
            int txnId, Integer customerId, String type, Double amount,
            String description, String paymentMode) {

        Transaction existing = getTransactionById(txnId);
        if (existing == null) {
            return error("Transaction not found.", "NOT_FOUND");
        }

        int newCustomerId = customerId != null ? customerId : existing.getCustomerId();
        if (getCustomerById(newCustomerId) == null) {
            return error("Customer not found.", "NOT_FOUND");
        }

        Transaction.Type newType = type != null ? parseType(type) : existing.getType();
        if (newType == null) {
            return error("Type must be CREDIT or DEBIT.", "BAD_REQUEST");
        }

        BigDecimal newAmount = amount != null
            ? validateAndRoundAmount(amount)
            : toMoney(existing.getAmount());
        if (newAmount == null) {
            return error("Amount must be a finite number greater than zero (max 100,000,000,000).", "BAD_REQUEST");
        }

        String newMode = paymentMode != null
            ? normalizePaymentMode(paymentMode)
            : existing.getPaymentMode();
        if (newMode == null) {
            return error("Invalid payment mode. Allowed: CASH, UPI, BANK, CARD, CHEQUE, OTHER.", "BAD_REQUEST");
        }

        String newDesc = description != null ? CsvUtils.sanitizeText(description) : existing.getDescription();
        if (newDesc.isEmpty()) {
            newDesc = (newType == Transaction.Type.CREDIT) ? "Udhaar" : "Jamah";
        }
        if (newDesc.length() > 240) {
            return error("Description must be 240 characters or fewer.", "BAD_REQUEST");
        }

        int prevCust = existing.getCustomerId();
        Transaction.Type prevType = existing.getType();
        double prevAmount = existing.getAmount();
        String prevDesc = existing.getDescription();
        String prevMode = existing.getPaymentMode();

        existing.setCustomerId(newCustomerId);
        existing.setType(newType);
        existing.setAmount(newAmount.doubleValue());
        existing.setDescription(newDesc);
        existing.setPaymentMode(newMode);

        try {
            fileHandler.saveTransactions(transactions);
        } catch (RuntimeException e) {
            existing.setCustomerId(prevCust);
            existing.setType(prevType);
            existing.setAmount(prevAmount);
            existing.setDescription(prevDesc);
            existing.setPaymentMode(prevMode);
            throw e;
        }

        return success("Transaction updated.", Map.of(
            "transaction", existing,
            "balance", getBalance(newCustomerId)
        ));
    }

    public synchronized Map<String, Object> deleteTransaction(int txnId) {
        Transaction existing = getTransactionById(txnId);
        if (existing == null) {
            return error("Transaction not found.", "NOT_FOUND");
        }

        int custId = existing.getCustomerId();
        List<Transaction> prevTransactions = new ArrayList<>(transactions);
        transactions.removeIf(t -> t.getTransactionId() == txnId);

        try {
            fileHandler.saveTransactions(transactions);
        } catch (RuntimeException e) {
            transactions.clear();
            transactions.addAll(prevTransactions);
            throw e;
        }

        return success("Transaction deleted.", Map.of("balance", getBalance(custId)));
    }

    // ══════════════════════════════════════════════
    //  BALANCE & SUMMARY (Exact BigDecimal Math)
    // ══════════════════════════════════════════════

    public synchronized double getBalance(int customerId) {
        return computeBalance(customerId).doubleValue();
    }

    private BigDecimal computeBalance(int customerId) {
        BigDecimal total = BigDecimal.ZERO;
        for (Transaction t : transactions) {
            if (t.getCustomerId() != customerId) continue;
            BigDecimal amt = toMoney(t.getAmount());
            total = (t.getType() == Transaction.Type.CREDIT)
                ? total.add(amt)
                : total.subtract(amt);
        }
        return total.setScale(2, RoundingMode.HALF_UP);
    }

    public synchronized Map<String, Object> getSummary() {
        BigDecimal totalCollect = BigDecimal.ZERO;
        BigDecimal totalPay = BigDecimal.ZERO;
        BigDecimal totalCreditVolume = BigDecimal.ZERO;
        BigDecimal totalDebitVolume = BigDecimal.ZERO;
        int owing = 0;
        int owe = 0;
        int settled = 0;

        Map<Integer, List<Transaction>> txnsByCustomer = transactions.stream()
            .collect(Collectors.groupingBy(Transaction::getCustomerId));

        List<Map<String, Object>> balanceSheet = new ArrayList<>();

        for (Customer c : customers) {
            List<Transaction> custTxns = txnsByCustomer.getOrDefault(c.getId(), List.of());
            BigDecimal cr = BigDecimal.ZERO;
            BigDecimal dr = BigDecimal.ZERO;
            String lastDate = "";

            for (Transaction t : custTxns) {
                BigDecimal amt = toMoney(t.getAmount());
                if (t.getType() == Transaction.Type.CREDIT) {
                    cr = cr.add(amt);
                } else {
                    dr = dr.add(amt);
                }
                if (t.getDate() != null && !t.getDate().isEmpty()) {
                    lastDate = t.getDate();
                }
            }

            BigDecimal balance = cr.subtract(dr).setScale(2, RoundingMode.HALF_UP);
            totalCreditVolume = totalCreditVolume.add(cr);
            totalDebitVolume = totalDebitVolume.add(dr);

            int cmp = balance.compareTo(BigDecimal.ZERO);
            if (cmp > 0) {
                owing++;
                totalCollect = totalCollect.add(balance);
            } else if (cmp < 0) {
                owe++;
                totalPay = totalPay.add(balance.abs());
            } else {
                settled++;
            }

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("customer", c);
            row.put("totalCredit", cr.setScale(2, RoundingMode.HALF_UP).doubleValue());
            row.put("totalDebit", dr.setScale(2, RoundingMode.HALF_UP).doubleValue());
            row.put("balance", balance.doubleValue());
            row.put("transactionCount", custTxns.size());
            row.put("lastTransactionDate", lastDate);
            balanceSheet.add(row);
        }

        // Monthly trend (sorted chronologically, up to last 6 active months)
        Map<YearMonth, BigDecimal[]> monthlyMap = new TreeMap<>();
        Map<String, BigDecimal> modeMap = new LinkedHashMap<>();
        for (Transaction t : transactions) {
            BigDecimal amt = toMoney(t.getAmount());
            String modeKey = t.getPaymentMode().isEmpty() ? "UNSPECIFIED" : t.getPaymentMode();
            modeMap.merge(modeKey, amt, BigDecimal::add);

            YearMonth ym = parseYearMonth(t.getDate());
            if (ym != null) {
                BigDecimal[] pair = monthlyMap.computeIfAbsent(ym, k -> new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
                if (t.getType() == Transaction.Type.CREDIT) {
                    pair[0] = pair[0].add(amt);
                } else {
                    pair[1] = pair[1].add(amt);
                }
            }
        }

        List<YearMonth> months = new ArrayList<>(monthlyMap.keySet());
        if (months.size() > 6) {
            months = months.subList(months.size() - 6, months.size());
        }
        List<Map<String, Object>> monthlyTrend = new ArrayList<>();
        for (YearMonth ym : months) {
            BigDecimal[] pair = monthlyMap.get(ym);
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("month", ym.format(MONTH_LABEL_FMT));
            item.put("credit", pair[0].setScale(2, RoundingMode.HALF_UP).doubleValue());
            item.put("debit", pair[1].setScale(2, RoundingMode.HALF_UP).doubleValue());
            monthlyTrend.add(item);
        }

        List<Map<String, Object>> paymentModeBreakdown = modeMap.entrySet().stream()
            .sorted(Map.Entry.<String, BigDecimal>comparingByValue().reversed())
            .map(e -> {
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("mode", e.getKey());
                item.put("total", e.getValue().setScale(2, RoundingMode.HALF_UP).doubleValue());
                return item;
            })
            .collect(Collectors.toList());

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalCustomers", customers.size());
        summary.put("totalTransactions", transactions.size());
        summary.put("customersOwingYou", owing);
        summary.put("customersYouOwe", owe);
        summary.put("settledAccounts", settled);
        summary.put("totalToCollect", totalCollect.setScale(2, RoundingMode.HALF_UP).doubleValue());
        summary.put("totalToPay", totalPay.setScale(2, RoundingMode.HALF_UP).doubleValue());
        summary.put("netPosition", totalCollect.subtract(totalPay).setScale(2, RoundingMode.HALF_UP).doubleValue());
        summary.put("totalCreditVolume", totalCreditVolume.setScale(2, RoundingMode.HALF_UP).doubleValue());
        summary.put("totalDebitVolume", totalDebitVolume.setScale(2, RoundingMode.HALF_UP).doubleValue());
        summary.put("monthlyTrend", monthlyTrend);
        summary.put("paymentModeBreakdown", paymentModeBreakdown);
        summary.put("balanceSheet", balanceSheet);
        return summary;
    }

    // ══════════════════════════════════════════════
    //  LEDGER FOR ONE CUSTOMER
    // ══════════════════════════════════════════════

    public synchronized Map<String, Object> getCustomerLedger(int customerId) {
        Customer c = getCustomerById(customerId);
        if (c == null) {
            return error("Customer not found.", "NOT_FOUND");
        }

        List<Transaction> txns = getTransactionsByCustomer(customerId);
        BigDecimal cr = BigDecimal.ZERO;
        BigDecimal dr = BigDecimal.ZERO;
        BigDecimal running = BigDecimal.ZERO;
        List<Map<String, Object>> entries = new ArrayList<>(txns.size());

        for (Transaction t : txns) {
            BigDecimal amt = toMoney(t.getAmount());
            if (t.getType() == Transaction.Type.CREDIT) {
                cr = cr.add(amt);
                running = running.add(amt);
            } else {
                dr = dr.add(amt);
                running = running.subtract(amt);
            }
            Map<String, Object> entry = new LinkedHashMap<>();
            entry.put("transaction", t);
            entry.put("runningBalance", running.setScale(2, RoundingMode.HALF_UP).doubleValue());
            entries.add(entry);
        }

        Map<String, Object> ledger = new LinkedHashMap<>();
        ledger.put("customer", c);
        ledger.put("transactions", txns);
        ledger.put("entries", entries);
        ledger.put("transactionCount", txns.size());
        ledger.put("totalCredit", cr.setScale(2, RoundingMode.HALF_UP).doubleValue());
        ledger.put("totalDebit", dr.setScale(2, RoundingMode.HALF_UP).doubleValue());
        ledger.put("netBalance", cr.subtract(dr).setScale(2, RoundingMode.HALF_UP).doubleValue());
        return ledger;
    }

    // ══════════════════════════════════════════════
    //  EXPORTS, BACKUP & HEALTH
    // ══════════════════════════════════════════════

    public synchronized String exportTransactionsCsv(
            Integer customerId, String type, String paymentMode, String query) {
        Map<Integer, String> custNames = customers.stream()
            .collect(Collectors.toMap(Customer::getId, Customer::getName));
        List<Transaction> rows = getTransactionsFiltered(customerId, type, paymentMode, query);

        StringBuilder sb = new StringBuilder();
        sb.append(CsvUtils.formatExportRow(
            "Transaction ID", "Customer ID", "Customer Name", "Type",
            "Amount (INR)", "Payment Mode", "Description", "Date"
        )).append('\n');

        for (Transaction t : rows) {
            sb.append(CsvUtils.formatExportRow(
                String.valueOf(t.getTransactionId()),
                String.valueOf(t.getCustomerId()),
                custNames.getOrDefault(t.getCustomerId(), "#" + t.getCustomerId()),
                t.getType().name(),
                toMoney(t.getAmount()).toPlainString(),
                t.getPaymentMode().isEmpty() ? "Unspecified" : t.getPaymentMode(),
                t.getDescription(),
                t.getDate()
            )).append('\n');
        }
        return sb.toString();
    }

    public synchronized String exportCustomerLedgerCsv(int customerId) {
        Map<String, Object> ledger = getCustomerLedger(customerId);
        if (ledger.containsKey("success") && !(boolean) ledger.get("success")) {
            return null;
        }
        Customer c = (Customer) ledger.get("customer");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> entries = (List<Map<String, Object>>) ledger.get("entries");

        StringBuilder sb = new StringBuilder();
        sb.append(CsvUtils.formatExportRow(
            "Customer", "Phone", "Transaction ID", "Type", "Amount (INR)",
            "Payment Mode", "Description", "Date", "Running Balance (INR)"
        )).append('\n');

        for (Map<String, Object> entry : entries) {
            Transaction t = (Transaction) entry.get("transaction");
            double runBal = (double) entry.get("runningBalance");
            sb.append(CsvUtils.formatExportRow(
                c.getName(),
                c.getPhone(),
                String.valueOf(t.getTransactionId()),
                t.getType().name(),
                toMoney(t.getAmount()).toPlainString(),
                t.getPaymentMode().isEmpty() ? "Unspecified" : t.getPaymentMode(),
                t.getDescription(),
                t.getDate(),
                toMoney(runBal).toPlainString()
            )).append('\n');
        }
        return sb.toString();
    }

    @SuppressWarnings("unchecked")
    public synchronized String exportSummaryCsv() {
        Map<String, Object> summary = getSummary();
        List<Map<String, Object>> rows = (List<Map<String, Object>>) summary.get("balanceSheet");

        StringBuilder sb = new StringBuilder();
        sb.append(CsvUtils.formatExportRow(
            "Customer ID", "Customer Name", "Phone", "Address",
            "Transactions", "Total Credit (INR)", "Total Debit (INR)",
            "Net Balance (INR)", "Status", "Last Activity"
        )).append('\n');

        rows.sort(Comparator.comparing(r -> ((Customer) r.get("customer")).getName().toLowerCase(Locale.ROOT)));
        for (Map<String, Object> r : rows) {
            Customer c = (Customer) r.get("customer");
            double bal = (double) r.get("balance");
            String status = bal > 0 ? "Owes You" : bal < 0 ? "You Owe" : "Settled";
            sb.append(CsvUtils.formatExportRow(
                String.valueOf(c.getId()),
                c.getName(),
                c.getPhone(),
                c.getAddress(),
                String.valueOf(r.get("transactionCount")),
                toMoney((double) r.get("totalCredit")).toPlainString(),
                toMoney((double) r.get("totalDebit")).toPlainString(),
                toMoney(bal).toPlainString(),
                status,
                String.valueOf(r.getOrDefault("lastTransactionDate", ""))
            )).append('\n');
        }
        return sb.toString();
    }

    public synchronized Map<String, Object> exportBackupSnapshot() {
        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("exportedAt", Instant.now().toString());
        snapshot.put("schemaVersion", 2);
        snapshot.put("customerCount", customers.size());
        snapshot.put("transactionCount", transactions.size());
        snapshot.put("nextCustomerId", custIdCounter);
        snapshot.put("nextTransactionId", txnIdCounter);
        snapshot.put("customers", List.copyOf(customers));
        snapshot.put("transactions", List.copyOf(transactions));
        return snapshot;
    }

    public synchronized Map<String, Object> getHealthStatus() {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("status", "UP");
        status.put("customers", customers.size());
        status.put("transactions", transactions.size());
        status.put("timestamp", Instant.now().toString());
        return status;
    }

    // ── Helpers ───────────────────────────────────

    private boolean isDuplicatePhone(String phone, int excludeCustomerId) {
        if (phone.isEmpty()) return false;
        String canonical = canonicalPhoneKey(phone);
        if (canonical.isEmpty()) return false;
        return customers.stream()
            .filter(c -> c.getId() != excludeCustomerId)
            .anyMatch(c -> !c.getPhone().isEmpty() && canonicalPhoneKey(c.getPhone()).equals(canonical));
    }

    private String validatePhone(String phone) {
        if (phone.isEmpty()) return null;
        if (!phone.matches("[+0-9()\\-\\s]+")) {
            return "Phone number can only contain digits, spaces, +, -, and parentheses.";
        }
        String digits = extractDigits(phone);
        if (digits.length() < 7 || digits.length() > 15) {
            return "Phone number must contain between 7 and 15 digits.";
        }
        return null;
    }

    private String extractDigits(String value) {
        if (value == null) return "";
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            if (c >= '0' && c <= '9') sb.append(c);
        }
        return sb.toString();
    }

    private String canonicalPhoneKey(String phone) {
        String digits = extractDigits(phone);
        if (digits.length() == 11 && digits.startsWith("0")) {
            return digits.substring(1);
        }
        if (digits.length() == 12 && digits.startsWith("91")) {
            return digits.substring(2);
        }
        return digits;
    }

    private BigDecimal validateAndRoundAmount(double amount) {
        if (!Double.isFinite(amount) || amount <= 0) {
            return null;
        }
        BigDecimal bd = BigDecimal.valueOf(amount).setScale(2, RoundingMode.HALF_UP);
        if (bd.compareTo(BigDecimal.ZERO) <= 0 || bd.compareTo(MAX_AMOUNT) > 0) {
            return null;
        }
        return bd;
    }

    private Transaction.Type parseType(String type) {
        if (type == null) return null;
        try {
            return Transaction.Type.valueOf(CsvUtils.sanitizeText(type).toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private String normalizePaymentMode(String paymentMode) {
        String clean = CsvUtils.sanitizeText(paymentMode).toUpperCase(Locale.ROOT);
        if (clean.isEmpty()) return "";
        return ALLOWED_PAYMENT_MODES.contains(clean) ? clean : null;
    }

    private BigDecimal toMoney(double value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP);
    }

    private YearMonth parseYearMonth(String dateStr) {
        if (dateStr == null || dateStr.trim().isEmpty()) return null;
        try {
            return YearMonth.from(LocalDateTime.parse(dateStr.trim(), Transaction.DATE_FORMATTER));
        } catch (Exception e) {
            return null;
        }
    }

    private Map<String, Object> success(String msg, Map<String, Object> data) {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("success", true);
        res.put("message", msg);
        if (data != null) res.putAll(data);
        return res;
    }

    private Map<String, Object> error(String msg, String code) {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("success", false);
        res.put("message", msg);
        res.put("errorCode", code);
        return res;
    }
}
