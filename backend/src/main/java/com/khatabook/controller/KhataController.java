package com.khatabook.controller;

import com.khatabook.model.Customer;
import com.khatabook.model.Transaction;
import com.khatabook.service.KhataService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173") // React dev server
public class KhataController {

    private final KhataService service;

    public KhataController(KhataService service) {
        this.service = service;
    }

    // ══════════════════════════════════════════════
    //  CUSTOMER ENDPOINTS
    // ══════════════════════════════════════════════

    // GET /api/customers — get all customers
    @GetMapping("/customers")
    public List<Customer> getAllCustomers() {
        return service.getAllCustomers();
    }

    // GET /api/customers/{id} — get one customer
    @GetMapping("/customers/{id}")
    public ResponseEntity<?> getCustomer(@PathVariable int id) {
        Customer c = service.getCustomerById(id);
        if (c == null)
            return ResponseEntity.notFound().build();
        return ResponseEntity.ok(c);
    }

    // POST /api/customers — add customer
    // Body: { "name": "Ramesh", "phone": "9876543210", "address": "Ludhiana" }
    @PostMapping("/customers")
    public ResponseEntity<Map<String, Object>> addCustomer(
            @RequestBody Map<String, String> body) {
        Map<String, Object> result = service.addCustomer(
            body.getOrDefault("name", ""),
            body.getOrDefault("phone", ""),
            body.getOrDefault("address", "")
        );
        boolean ok = (boolean) result.get("success");
        return ok ? ResponseEntity.ok(result)
                  : ResponseEntity.badRequest().body(result);
    }

    // DELETE /api/customers/{id} — delete customer + transactions
    @DeleteMapping("/customers/{id}")
    public ResponseEntity<Map<String, Object>> deleteCustomer(
            @PathVariable int id) {
        Map<String, Object> result = service.deleteCustomer(id);
        boolean ok = (boolean) result.get("success");
        return ok ? ResponseEntity.ok(result)
                  : ResponseEntity.badRequest().body(result);
    }

    // GET /api/customers/search?q=ramesh — search customers
    @GetMapping("/customers/search")
    public List<Customer> searchCustomers(@RequestParam String q) {
        return service.searchCustomers(q);
    }

    // ══════════════════════════════════════════════
    //  LEDGER ENDPOINT
    // ══════════════════════════════════════════════

    // GET /api/customers/{id}/ledger — full ledger for one customer
    @GetMapping("/customers/{id}/ledger")
    public ResponseEntity<?> getLedger(@PathVariable int id) {
        Map<String, Object> ledger = service.getCustomerLedger(id);
        boolean ok = (boolean) ledger.getOrDefault("success", true);
        if (ledger.containsKey("success") && !ok)
            return ResponseEntity.notFound().build();
        return ResponseEntity.ok(ledger);
    }

    // ══════════════════════════════════════════════
    //  TRANSACTION ENDPOINTS
    // ══════════════════════════════════════════════

    // GET /api/transactions — all transactions
    @GetMapping("/transactions")
    public List<Transaction> getAllTransactions() {
        return service.getAllTransactions();
    }

    // POST /api/transactions — record a transaction
    // Body: { "customerId": 1, "type": "CREDIT", "amount": 500.0, "description": "Goods" }
    @PostMapping("/transactions")
    public ResponseEntity<Map<String, Object>> addTransaction(
            @RequestBody Map<String, Object> body) {
        int    customerId  = Integer.parseInt(body.get("customerId").toString());
        String type        = body.getOrDefault("type", "CREDIT").toString();
        double amount      = Double.parseDouble(body.get("amount").toString());
        String description = body.getOrDefault("description", "").toString();

        Map<String, Object> result = service.addTransaction(
            customerId, type, amount, description);
        boolean ok = (boolean) result.get("success");
        return ok ? ResponseEntity.ok(result)
                  : ResponseEntity.badRequest().body(result);
    }

    // ══════════════════════════════════════════════
    //  SUMMARY ENDPOINT
    // ══════════════════════════════════════════════

    // GET /api/summary — full financial summary report
    @GetMapping("/summary")
    public Map<String, Object> getSummary() {
        return service.getSummary();
    }
}
