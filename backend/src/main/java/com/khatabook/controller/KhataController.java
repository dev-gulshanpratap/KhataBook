package com.khatabook.controller;

import com.khatabook.model.Customer;
import com.khatabook.model.Transaction;
import com.khatabook.service.KhataService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class KhataController {

    private static final MediaType CSV_MEDIA_TYPE =
        new MediaType("text", "csv", StandardCharsets.UTF_8);

    private final KhataService service;

    public KhataController(KhataService service) {
        this.service = service;
    }

    // ══════════════════════════════════════════════
    //  HEALTH ENDPOINT
    // ══════════════════════════════════════════════

    @GetMapping("/health")
    public Map<String, Object> health() {
        return service.getHealthStatus();
    }

    // ══════════════════════════════════════════════
    //  CUSTOMER ENDPOINTS
    // ══════════════════════════════════════════════

    @GetMapping("/customers")
    public List<Customer> getAllCustomers() {
        return service.getAllCustomers();
    }

    @GetMapping("/customers/search")
    public List<Customer> searchCustomers(@RequestParam(defaultValue = "") String q) {
        return service.searchCustomers(q);
    }

    @GetMapping("/customers/{id}")
    public ResponseEntity<?> getCustomer(@PathVariable int id) {
        Customer c = service.getCustomerById(id);
        if (c == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("success", false, "message", "Customer not found."));
        }
        return ResponseEntity.ok(c);
    }

    @PostMapping("/customers")
    public ResponseEntity<Map<String, Object>> addCustomer(
            @RequestBody(required = false) Map<String, Object> body) {
        if (body == null) {
            return badRequest("Request body is required.");
        }
        Map<String, Object> result = service.addCustomer(
            asString(body.get("name")),
            asString(body.get("phone")),
            asString(body.get("address"))
        );
        return mapResult(result);
    }

    @PutMapping("/customers/{id}")
    public ResponseEntity<Map<String, Object>> updateCustomer(
            @PathVariable int id,
            @RequestBody(required = false) Map<String, Object> body) {
        if (body == null) {
            return badRequest("Request body is required.");
        }
        String name = body.containsKey("name") ? asString(body.get("name")) : null;
        String phone = body.containsKey("phone") ? asString(body.get("phone")) : null;
        String address = body.containsKey("address") ? asString(body.get("address")) : null;
        return mapResult(service.updateCustomer(id, name, phone, address));
    }

    @DeleteMapping("/customers/{id}")
    public ResponseEntity<Map<String, Object>> deleteCustomer(@PathVariable int id) {
        return mapResult(service.deleteCustomer(id));
    }

    // ══════════════════════════════════════════════
    //  LEDGER ENDPOINT
    // ══════════════════════════════════════════════

    @GetMapping("/customers/{id}/ledger")
    public ResponseEntity<?> getLedger(@PathVariable int id) {
        Map<String, Object> ledger = service.getCustomerLedger(id);
        boolean ok = (boolean) ledger.getOrDefault("success", true);
        if (ledger.containsKey("success") && !ok) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("success", false, "message", "Customer not found."));
        }
        return ResponseEntity.ok(ledger);
    }

    // ══════════════════════════════════════════════
    //  TRANSACTION ENDPOINTS
    // ══════════════════════════════════════════════

    @GetMapping("/transactions")
    public List<Transaction> getTransactions(
            @RequestParam(required = false) Integer customerId,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String paymentMode,
            @RequestParam(required = false) String q) {
        if (customerId == null && type == null && paymentMode == null && q == null) {
            return service.getAllTransactions();
        }
        return service.getTransactionsFiltered(customerId, type, paymentMode, q);
    }

    @PostMapping("/transactions")
    public ResponseEntity<Map<String, Object>> addTransaction(
            @RequestBody(required = false) Map<String, Object> body) {
        if (body == null) {
            return badRequest("Request body is required.");
        }
        Integer customerId = parseInteger(body.get("customerId"));
        if (customerId == null) {
            return badRequest("Valid customerId is required.");
        }
        Double amount = parseDouble(body.get("amount"));
        if (amount == null) {
            return badRequest("Valid numeric amount is required.");
        }
        String type = asStringOrDefault(body.get("type"), "CREDIT");
        String description = asString(body.get("description"));
        String paymentMode = asString(body.get("paymentMode"));

        return mapResult(service.addTransaction(customerId, type, amount, description, paymentMode));
    }

    @PutMapping("/transactions/{id}")
    public ResponseEntity<Map<String, Object>> updateTransaction(
            @PathVariable int id,
            @RequestBody(required = false) Map<String, Object> body) {
        if (body == null) {
            return badRequest("Request body is required.");
        }
        Integer customerId = null;
        if (body.containsKey("customerId") && body.get("customerId") != null) {
            customerId = parseInteger(body.get("customerId"));
            if (customerId == null) {
                return badRequest("Valid customerId is required.");
            }
        }
        Double amount = null;
        if (body.containsKey("amount") && body.get("amount") != null) {
            amount = parseDouble(body.get("amount"));
            if (amount == null) {
                return badRequest("Valid numeric amount is required.");
            }
        }
        String type = body.containsKey("type") ? asString(body.get("type")) : null;
        String description = body.containsKey("description") ? asString(body.get("description")) : null;
        String paymentMode = body.containsKey("paymentMode") ? asString(body.get("paymentMode")) : null;

        return mapResult(service.updateTransaction(id, customerId, type, amount, description, paymentMode));
    }

    @DeleteMapping("/transactions/{id}")
    public ResponseEntity<Map<String, Object>> deleteTransaction(@PathVariable int id) {
        return mapResult(service.deleteTransaction(id));
    }

    // ══════════════════════════════════════════════
    //  SUMMARY, EXPORTS & BACKUP ENDPOINTS
    // ══════════════════════════════════════════════

    @GetMapping("/summary")
    public Map<String, Object> getSummary() {
        return service.getSummary();
    }

    @GetMapping("/export/transactions.csv")
    public ResponseEntity<byte[]> exportTransactionsCsv(
            @RequestParam(required = false) Integer customerId,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String paymentMode,
            @RequestParam(required = false) String q) {
        String csv = service.exportTransactionsCsv(customerId, type, paymentMode, q);
        return csvResponse("transactions.csv", csv);
    }

    @GetMapping("/export/summary.csv")
    public ResponseEntity<byte[]> exportSummaryCsv() {
        return csvResponse("balance-sheet.csv", service.exportSummaryCsv());
    }

    @GetMapping("/export/customers/{id}/ledger.csv")
    public ResponseEntity<?> exportCustomerLedgerCsv(@PathVariable int id) {
        String csv = service.exportCustomerLedgerCsv(id);
        if (csv == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("success", false, "message", "Customer not found."));
        }
        return csvResponse("customer-" + id + "-ledger.csv", csv);
    }

    @GetMapping("/backup")
    public ResponseEntity<Map<String, Object>> exportBackup() {
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"ledger-backup.json\"")
            .body(service.exportBackupSnapshot());
    }

    // ── Helpers ───────────────────────────────────

    private ResponseEntity<byte[]> csvResponse(String filename, String content) {
        // Prepend UTF-8 BOM so Microsoft Excel displays ₹ and Hindi characters properly
        byte[] bytes = ("\uFEFF" + content).getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
            .contentType(CSV_MEDIA_TYPE)
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
            .body(bytes);
    }

    private ResponseEntity<Map<String, Object>> mapResult(Map<String, Object> result) {
        boolean ok = Boolean.TRUE.equals(result.get("success"));
        if (ok) {
            return ResponseEntity.ok(result);
        }
        String code = String.valueOf(result.getOrDefault("errorCode", "BAD_REQUEST"));
        HttpStatus status = switch (code) {
            case "NOT_FOUND" -> HttpStatus.NOT_FOUND;
            case "CONFLICT" -> HttpStatus.CONFLICT;
            default -> HttpStatus.BAD_REQUEST;
        };
        return ResponseEntity.status(status).body(result);
    }

    private ResponseEntity<Map<String, Object>> badRequest(String message) {
        return ResponseEntity.badRequest().body(Map.of("success", false, "message", message));
    }

    private String asString(Object value) {
        return value == null ? "" : value.toString();
    }

    private String asStringOrDefault(Object value, String fallback) {
        if (value == null) return fallback;
        String s = value.toString().trim();
        return s.isEmpty() ? fallback : s;
    }

    private Integer parseInteger(Object value) {
        if (value == null) return null;
        if (value instanceof Integer i) return i;
        if (value instanceof Number n) {
            double d = n.doubleValue();
            if (!Double.isFinite(d) || d != Math.rint(d)) return null;
            return n.intValue();
        }
        try {
            return Integer.parseInt(value.toString().trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private Double parseDouble(Object value) {
        if (value == null) return null;
        if (value instanceof Number n) {
            double d = n.doubleValue();
            return Double.isFinite(d) ? d : null;
        }
        try {
            double d = Double.parseDouble(value.toString().trim());
            return Double.isFinite(d) ? d : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
