package com.khatabook.repository;

import com.khatabook.model.Customer;
import com.khatabook.model.Transaction;
import org.springframework.stereotype.Repository;

import java.io.*;
import java.util.*;

@Repository
public class FileHandler {

    private static final String DATA_DIR   = "khata_data";
    private static final String CUST_FILE  = DATA_DIR + "/customers.txt";
    private static final String TXN_FILE   = DATA_DIR + "/transactions.txt";
    private static final String CTR_FILE   = DATA_DIR + "/counters.txt";

    // Auto-create data directory on startup
    static {
        new File(DATA_DIR).mkdirs();
    }

    // ══════════════════════════════════════════════
    //  CUSTOMER FILE OPERATIONS
    // ══════════════════════════════════════════════

    public List<Customer> loadCustomers() {
        List<Customer> list = new ArrayList<>();
        File f = new File(CUST_FILE);
        if (!f.exists()) return list;

        try (BufferedReader br = new BufferedReader(new FileReader(f))) {
            String line;
            while ((line = br.readLine()) != null) {
                line = line.trim();
                if (!line.isEmpty() && !line.startsWith("#")) {
                    Customer c = Customer.fromFileString(line);
                    if (c != null) list.add(c);
                }
            }
        } catch (IOException e) {
            System.err.println("Error loading customers: " + e.getMessage());
        }
        return list;
    }

    public void appendCustomer(Customer customer) {
        try (BufferedWriter bw = new BufferedWriter(
                new FileWriter(CUST_FILE, true))) {
            File f = new File(CUST_FILE);
            if (f.length() == 0) {
                bw.write("# KhataBook Customers | id,name,phone,address");
                bw.newLine();
            }
            bw.write(customer.toFileString());
            bw.newLine();
        } catch (IOException e) {
            System.err.println("Error appending customer: " + e.getMessage());
        }
    }

    public void saveCustomers(List<Customer> customers) {
        try (BufferedWriter bw = new BufferedWriter(
                new FileWriter(CUST_FILE, false))) {
            bw.write("# KhataBook Customers | id,name,phone,address");
            bw.newLine();
            for (Customer c : customers) {
                bw.write(c.toFileString());
                bw.newLine();
            }
        } catch (IOException e) {
            System.err.println("Error saving customers: " + e.getMessage());
        }
    }

    // ══════════════════════════════════════════════
    //  TRANSACTION FILE OPERATIONS
    // ══════════════════════════════════════════════

    public List<Transaction> loadTransactions() {
        List<Transaction> list = new ArrayList<>();
        File f = new File(TXN_FILE);
        if (!f.exists()) return list;

        try (BufferedReader br = new BufferedReader(new FileReader(f))) {
            String line;
            while ((line = br.readLine()) != null) {
                line = line.trim();
                if (!line.isEmpty() && !line.startsWith("#")) {
                    Transaction t = Transaction.fromFileString(line);
                    if (t != null) list.add(t);
                }
            }
        } catch (IOException e) {
            System.err.println("Error loading transactions: " + e.getMessage());
        }
        return list;
    }

    public void appendTransaction(Transaction txn) {
        try (BufferedWriter bw = new BufferedWriter(
                new FileWriter(TXN_FILE, true))) {
            File f = new File(TXN_FILE);
            if (f.length() == 0) {
                bw.write("# KhataBook Transactions | txnId,custId,type,amount,desc,date");
                bw.newLine();
            }
            bw.write(txn.toFileString());
            bw.newLine();
        } catch (IOException e) {
            System.err.println("Error appending transaction: " + e.getMessage());
        }
    }

    public void saveTransactions(List<Transaction> transactions) {
        try (BufferedWriter bw = new BufferedWriter(
                new FileWriter(TXN_FILE, false))) {
            bw.write("# KhataBook Transactions | txnId,custId,type,amount,desc,date");
            bw.newLine();
            for (Transaction t : transactions) {
                bw.write(t.toFileString());
                bw.newLine();
            }
        } catch (IOException e) {
            System.err.println("Error saving transactions: " + e.getMessage());
        }
    }

    // ══════════════════════════════════════════════
    //  ID COUNTER FILE OPERATIONS
    // ══════════════════════════════════════════════

    public int[] loadCounters() {
        File f = new File(CTR_FILE);
        if (!f.exists()) return new int[]{1, 1};
        try (BufferedReader br = new BufferedReader(new FileReader(f))) {
            int cid = Integer.parseInt(br.readLine().trim());
            int tid = Integer.parseInt(br.readLine().trim());
            return new int[]{cid, tid};
        } catch (Exception e) {
            return new int[]{1, 1};
        }
    }

    public void saveCounters(int custId, int txnId) {
        try (BufferedWriter bw = new BufferedWriter(new FileWriter(CTR_FILE))) {
            bw.write(String.valueOf(custId)); bw.newLine();
            bw.write(String.valueOf(txnId));  bw.newLine();
        } catch (IOException e) {
            System.err.println("Error saving counters: " + e.getMessage());
        }
    }
}
