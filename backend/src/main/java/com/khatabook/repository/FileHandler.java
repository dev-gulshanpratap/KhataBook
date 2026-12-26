package com.khatabook.repository;

import com.khatabook.model.Customer;
import com.khatabook.model.Transaction;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Repository;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.List;

@Repository
public class FileHandler {

    private static final String CUSTOMERS_HEADER = "# KhataBook Customers | id,name,phone,address";
    private static final String TRANSACTIONS_HEADER = "# KhataBook Transactions | txnId,custId,type,amount,desc,date,paymentMode";

    private final Path dataDir;
    private final Path custFile;
    private final Path txnFile;
    private final Path ctrFile;

    public FileHandler() {
        this("khata_data");
    }

    @Autowired
    public FileHandler(@Value("${khata.data.dir:khata_data}") String dataDir) {
        String resolved = (dataDir == null || dataDir.trim().isEmpty()) ? "khata_data" : dataDir.trim();
        this.dataDir = Paths.get(resolved).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.dataDir);
        } catch (IOException e) {
            throw new UncheckedIOException("Unable to create data directory: " + this.dataDir, e);
        }
        this.custFile = this.dataDir.resolve("customers.txt");
        this.txnFile = this.dataDir.resolve("transactions.txt");
        this.ctrFile = this.dataDir.resolve("counters.txt");
    }

    public Path getDataDir() {
        return dataDir;
    }

    // ══════════════════════════════════════════════
    //  CUSTOMER FILE OPERATIONS
    // ══════════════════════════════════════════════

    public synchronized List<Customer> loadCustomers() {
        List<Customer> list = new ArrayList<>();
        if (!Files.exists(custFile)) return list;

        try (BufferedReader br = Files.newBufferedReader(custFile, StandardCharsets.UTF_8)) {
            String line;
            int lineNo = 0;
            while ((line = br.readLine()) != null) {
                lineNo++;
                if (lineNo == 1 && line.startsWith("\uFEFF")) {
                    line = line.substring(1);
                }
                String trimmed = line.trim();
                if (trimmed.isEmpty() || trimmed.startsWith("#")) continue;
                Customer c = Customer.fromFileString(trimmed);
                if (c != null) {
                    list.add(c);
                } else {
                    System.err.println("Skipping malformed customer row at line " + lineNo);
                }
            }
        } catch (IOException e) {
            throw new UncheckedIOException("Error loading customers from " + custFile, e);
        }
        return list;
    }

    public synchronized void appendCustomer(Customer customer) {
        try {
            boolean writeHeader = !Files.exists(custFile) || Files.size(custFile) == 0;
            try (BufferedWriter bw = Files.newBufferedWriter(
                custFile, StandardCharsets.UTF_8,
                StandardOpenOption.CREATE, StandardOpenOption.APPEND)) {
                if (writeHeader) {
                    bw.write(CUSTOMERS_HEADER);
                    bw.newLine();
                }
                bw.write(customer.toFileString());
                bw.newLine();
            }
        } catch (IOException e) {
            throw new UncheckedIOException("Error appending customer to " + custFile, e);
        }
    }

    public synchronized void saveCustomers(List<Customer> customers) {
        List<String> lines = new ArrayList<>(customers.size() + 1);
        lines.add(CUSTOMERS_HEADER);
        for (Customer c : customers) {
            lines.add(c.toFileString());
        }
        writeAtomically(custFile, lines);
    }

    // ══════════════════════════════════════════════
    //  TRANSACTION FILE OPERATIONS
    // ══════════════════════════════════════════════

    public synchronized List<Transaction> loadTransactions() {
        List<Transaction> list = new ArrayList<>();
        if (!Files.exists(txnFile)) return list;

        try (BufferedReader br = Files.newBufferedReader(txnFile, StandardCharsets.UTF_8)) {
            String line;
            int lineNo = 0;
            while ((line = br.readLine()) != null) {
                lineNo++;
                if (lineNo == 1 && line.startsWith("\uFEFF")) {
                    line = line.substring(1);
                }
                String trimmed = line.trim();
                if (trimmed.isEmpty() || trimmed.startsWith("#")) continue;
                Transaction t = Transaction.fromFileString(trimmed);
                if (t != null) {
                    list.add(t);
                } else {
                    System.err.println("Skipping malformed transaction row at line " + lineNo);
                }
            }
        } catch (IOException e) {
            throw new UncheckedIOException("Error loading transactions from " + txnFile, e);
        }
        return list;
    }

    public synchronized void appendTransaction(Transaction txn) {
        try {
            boolean writeHeader = !Files.exists(txnFile) || Files.size(txnFile) == 0;
            try (BufferedWriter bw = Files.newBufferedWriter(
                txnFile, StandardCharsets.UTF_8,
                StandardOpenOption.CREATE, StandardOpenOption.APPEND)) {
                if (writeHeader) {
                    bw.write(TRANSACTIONS_HEADER);
                    bw.newLine();
                }
                bw.write(txn.toFileString());
                bw.newLine();
            }
        } catch (IOException e) {
            throw new UncheckedIOException("Error appending transaction to " + txnFile, e);
        }
    }

    public synchronized void saveTransactions(List<Transaction> transactions) {
        List<String> lines = new ArrayList<>(transactions.size() + 1);
        lines.add(TRANSACTIONS_HEADER);
        for (Transaction t : transactions) {
            lines.add(t.toFileString());
        }
        writeAtomically(txnFile, lines);
    }

    // ══════════════════════════════════════════════
    //  ID COUNTER FILE OPERATIONS
    // ══════════════════════════════════════════════

    public synchronized int[] loadCounters() {
        if (!Files.exists(ctrFile)) return new int[]{1, 1};
        try (BufferedReader br = Files.newBufferedReader(ctrFile, StandardCharsets.UTF_8)) {
            String cidLine = br.readLine();
            String tidLine = br.readLine();
            if (cidLine == null || tidLine == null) return new int[]{1, 1};
            if (cidLine.startsWith("\uFEFF")) cidLine = cidLine.substring(1);
            int cid = Math.max(1, Integer.parseInt(cidLine.trim()));
            int tid = Math.max(1, Integer.parseInt(tidLine.trim()));
            return new int[]{cid, tid};
        } catch (IOException | NumberFormatException e) {
            System.err.println("Recovering counters from existing records: " + e.getMessage());
            return new int[]{1, 1};
        }
    }

    public synchronized void saveCounters(int custId, int txnId) {
        List<String> lines = List.of(String.valueOf(custId), String.valueOf(txnId));
        writeAtomically(ctrFile, lines);
    }

    // ── Atomic UTF-8 writer ───────────────────────
    private void writeAtomically(Path target, List<String> lines) {
        Path tmp = null;
        try {
            Files.createDirectories(dataDir);
            tmp = Files.createTempFile(dataDir, target.getFileName().toString() + ".", ".tmp");
            try (BufferedWriter bw = Files.newBufferedWriter(tmp, StandardCharsets.UTF_8)) {
                for (String line : lines) {
                    bw.write(line);
                    bw.newLine();
                }
            }
            try {
                Files.move(tmp, target, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            } catch (AtomicMoveNotSupportedException ex) {
                Files.move(tmp, target, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException e) {
            if (tmp != null) {
                try {
                    Files.deleteIfExists(tmp);
                } catch (IOException ignored) {
                    // Best-effort cleanup
                }
            }
            throw new UncheckedIOException("Error saving file: " + target, e);
        }
    }
}
