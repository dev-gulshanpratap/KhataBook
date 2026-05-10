package com.khatabook.service;

import com.khatabook.model.Customer;
import com.khatabook.model.Transaction;
import com.khatabook.repository.FileHandler;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class KhataService {

    private final FileHandler fileHandler;
    private List<Customer>    customers;
    private List<Transaction> transactions;
    private int custIdCounter;
    private int txnIdCounter;

    public KhataService(FileHandler fileHandler) {
        this.fileHandler  = fileHandler;
        this.customers    = fileHandler.loadCustomers();
        this.transactions = fileHandler.loadTransactions();
        int[] counters    = fileHandler.loadCounters();
        this.custIdCounter = counters[0];
        this.txnIdCounter  = counters[1];
        System.out.println("✅ Loaded " + customers.size() + " customers, "
                         + transactions.size() + " transactions.");
    }

    // ══════════════════════════════════════════════
    //  CUSTOMER OPERATIONS
    // ══════════════════════════════════════════════

    public List<Customer> getAllCustomers() {
        return Collections.unmodifiableList(customers);
    }

    public Customer getCustomerById(int id) {
        return customers.stream()
            .filter(c -> c.getId() == id)
            .findFirst().orElse(null);
    }

    public Map<String, Object> addCustomer(String name, String phone, String address) {
        // Validation
        if (name == null || name.trim().isEmpty())
            return error("Name cannot be empty.");

        // Duplicate phone check
        if (!phone.isEmpty()) {
            boolean dup = customers.stream()
                .anyMatch(c -> c.getPhone().equals(phone.trim()));
            if (dup) return error("Phone number already registered.");
        }

        Customer c = new Customer(custIdCounter, name.trim(),
                                  phone.trim(), address.trim());
        customers.add(c);
        custIdCounter++;
        fileHandler.appendCustomer(c);
        fileHandler.saveCounters(custIdCounter, txnIdCounter);

        return success("Customer added successfully.", Map.of("customer", c));
    }

    public Map<String, Object> deleteCustomer(int id) {
        Customer c = getCustomerById(id);
        if (c == null) return error("Customer not found.");

        customers.removeIf(x -> x.getId() == id);
        transactions.removeIf(t -> t.getCustomerId() == id);
        fileHandler.saveCustomers(customers);
        fileHandler.saveTransactions(transactions);

        return success("Customer deleted.", null);
    }

    public List<Customer> searchCustomers(String query) {
        String q = query.toLowerCase().trim();
        return customers.stream()
            .filter(c -> c.getName().toLowerCase().contains(q)
                      || c.getPhone().contains(q))
            .collect(Collectors.toList());
    }

    // ══════════════════════════════════════════════
    //  TRANSACTION OPERATIONS
    // ══════════════════════════════════════════════

    public List<Transaction> getAllTransactions() {
        return Collections.unmodifiableList(transactions);
    }

    public List<Transaction> getTransactionsByCustomer(int customerId) {
        return transactions.stream()
            .filter(t -> t.getCustomerId() == customerId)
            .collect(Collectors.toList());
    }

    public Map<String, Object> addTransaction(int customerId,
            String type, double amount, String description) {

        Customer c = getCustomerById(customerId);
        if (c == null) return error("Customer not found.");
        if (amount <= 0) return error("Amount must be greater than zero.");

        Transaction.Type txnType;
        try {
            txnType = Transaction.Type.valueOf(type.toUpperCase());
        } catch (Exception e) {
            return error("Type must be CREDIT or DEBIT.");
        }

        String desc = (description == null || description.trim().isEmpty())
                    ? (txnType == Transaction.Type.CREDIT ? "Udhaar" : "Jamah")
                    : description.trim();

        Transaction txn = new Transaction(txnIdCounter, customerId,
                                          txnType, amount, desc);
        transactions.add(txn);
        txnIdCounter++;
        fileHandler.appendTransaction(txn);
        fileHandler.saveCounters(custIdCounter, txnIdCounter);

        double balance = getBalance(customerId);
        return success("Transaction recorded.", Map.of(
            "transaction", txn,
            "balance", balance
        ));
    }

    // ══════════════════════════════════════════════
    //  BALANCE & SUMMARY
    // ══════════════════════════════════════════════

    public double getBalance(int customerId) {
        return transactions.stream()
            .filter(t -> t.getCustomerId() == customerId)
            .mapToDouble(t -> t.getType() == Transaction.Type.CREDIT
                            ? t.getAmount() : -t.getAmount())
            .sum();
    }

    public Map<String, Object> getSummary() {
        double totalCollect = 0, totalPay = 0;
        int owing = 0, owe = 0, settled = 0;

        List<Map<String, Object>> balanceSheet = new ArrayList<>();

        for (Customer c : customers) {
            double balance = getBalance(c.getId());
            double cr = transactions.stream()
                .filter(t -> t.getCustomerId() == c.getId()
                          && t.getType() == Transaction.Type.CREDIT)
                .mapToDouble(Transaction::getAmount).sum();
            double dr = transactions.stream()
                .filter(t -> t.getCustomerId() == c.getId()
                          && t.getType() == Transaction.Type.DEBIT)
                .mapToDouble(Transaction::getAmount).sum();

            if (balance > 0) { owing++; totalCollect += balance; }
            else if (balance < 0) { owe++; totalPay += Math.abs(balance); }
            else settled++;

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("customer", c);
            row.put("totalCredit", cr);
            row.put("totalDebit", dr);
            row.put("balance", balance);
            balanceSheet.add(row);
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalCustomers",    customers.size());
        summary.put("totalTransactions", transactions.size());
        summary.put("customersOwingYou", owing);
        summary.put("customersYouOwe",   owe);
        summary.put("settledAccounts",   settled);
        summary.put("totalToCollect",    totalCollect);
        summary.put("totalToPay",        totalPay);
        summary.put("netPosition",       totalCollect - totalPay);
        summary.put("balanceSheet",      balanceSheet);
        return summary;
    }

    // ══════════════════════════════════════════════
    //  LEDGER FOR ONE CUSTOMER
    // ══════════════════════════════════════════════

    public Map<String, Object> getCustomerLedger(int customerId) {
        Customer c = getCustomerById(customerId);
        if (c == null) return error("Customer not found.");

        List<Transaction> txns = getTransactionsByCustomer(customerId);
        double cr = txns.stream().filter(t -> t.getType() == Transaction.Type.CREDIT)
                        .mapToDouble(Transaction::getAmount).sum();
        double dr = txns.stream().filter(t -> t.getType() == Transaction.Type.DEBIT)
                        .mapToDouble(Transaction::getAmount).sum();

        Map<String, Object> ledger = new LinkedHashMap<>();
        ledger.put("customer",     c);
        ledger.put("transactions", txns);
        ledger.put("totalCredit",  cr);
        ledger.put("totalDebit",   dr);
        ledger.put("netBalance",   cr - dr);
        return ledger;
    }

    // ── Helpers ───────────────────────────────────
    private Map<String, Object> success(String msg, Map<String, Object> data) {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("success", true);
        res.put("message", msg);
        if (data != null) res.putAll(data);
        return res;
    }

    private Map<String, Object> error(String msg) {
        return Map.of("success", false, "message", msg);
    }
}
