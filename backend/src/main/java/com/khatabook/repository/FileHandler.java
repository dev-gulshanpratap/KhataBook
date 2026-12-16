package com.khatabook.repository;

import com.khatabook.model.Customer;
import com.khatabook.model.Transaction;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Repository;

import java.io.*;
import java.util.*;

@Repository
public class FileHandler {

    private final String custFile;
    private final String txnFile;
    private final String ctrFile;

    public FileHandler() {
        this("khata_data");
    }

    @Autowired
    public FileHandler(@Value("${khata.data.dir:khata_data}") String dataDir) {
        String baseDir = (dataDir == null || dataDir.trim().isEmpty()) ? "khata_data" : dataDir.trim();
        new File(baseDir).mkdirs();
        this.custFile = baseDir + "/customers.txt";
        this.txnFile  = baseDir + "/transactions.txt";
        this.ctrFile  = baseDir + "/counters.txt";
    }

    // ══════════════════════════════════════════════
    //  CUSTOMER FILE OPERATIONS
    // ══════════════════════════════════════════════

    public List<Customer> loadCustomers() {
        List<Customer> list = new ArrayList<>();
        File f = new File(this.custFile);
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
                new FileWriter(this.custFile, true))) {
            File f = new File(this.custFile);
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
                new FileWriter(this.custFile, false))) {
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
        File f = new File(this.txnFile);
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
                new FileWriter(this.txnFile, true))) {
            File f = new File(this.txnFile);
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
                new FileWriter(this.txnFile, false))) {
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
        File f = new File(this.ctrFile);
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
        try (BufferedWriter bw = new BufferedWriter(new FileWriter(this.ctrFile))) {
            bw.write(String.valueOf(custId)); bw.newLine();
            bw.write(String.valueOf(txnId));  bw.newLine();
        } catch (IOException e) {
            System.err.println("Error saving counters: " + e.getMessage());
        }
    }
}
