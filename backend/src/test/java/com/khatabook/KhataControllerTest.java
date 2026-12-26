package com.khatabook;

import com.khatabook.controller.ApiExceptionHandler;
import com.khatabook.controller.KhataController;
import com.khatabook.repository.FileHandler;
import com.khatabook.service.KhataService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.nio.file.Path;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class KhataControllerTest {

    @TempDir
    Path tempDir;

    private MockMvc mockMvc;

    @BeforeEach
    void setup() {
        KhataService service = new KhataService(new FileHandler(tempDir.toString()));
        mockMvc = MockMvcBuilders.standaloneSetup(new KhataController(service))
            .setControllerAdvice(new ApiExceptionHandler())
            .build();
    }

    @Test
    void createsCustomerRecordsTransactionAndFetchesSummary() throws Exception {
        mockMvc.perform(post("/api/customers")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Rohan\",\"phone\":\"9876501234\",\"address\":\"Kanpur\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.success").value(true))
            .andExpect(jsonPath("$.customer.id").value(1));

        mockMvc.perform(post("/api/transactions")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"customerId\":1,\"type\":\"CREDIT\",\"amount\":900,\"description\":\"Order\",\"paymentMode\":\"UPI\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.success").value(true))
            .andExpect(jsonPath("$.balance").value(900.0))
            .andExpect(jsonPath("$.transaction.paymentMode").value("UPI"));

        mockMvc.perform(get("/api/customers/1/ledger"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.netBalance").value(900.0))
            .andExpect(jsonPath("$.entries[0].runningBalance").value(900.0));

        mockMvc.perform(get("/api/summary"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalCustomers").value(1))
            .andExpect(jsonPath("$.totalToCollect").value(900.0));
    }

    @Test
    void supportsCustomerAndTransactionCrudWithProperStatusCodes() throws Exception {
        mockMvc.perform(post("/api/customers")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Priya\",\"phone\":\"9876509999\",\"address\":\"Delhi\"}"))
            .andExpect(status().isOk());

        // Duplicate phone -> 409 Conflict
        mockMvc.perform(post("/api/customers")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Other\",\"phone\":\"+91 98765 09999\",\"address\":\"Noida\"}"))
            .andExpect(status().isConflict());

        // Edit customer
        mockMvc.perform(put("/api/customers/1")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Priya Verma\",\"address\":\"Noida\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.customer.name").value("Priya Verma"))
            .andExpect(jsonPath("$.customer.address").value("Noida"));

        // Add & filter transaction
        mockMvc.perform(post("/api/transactions")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"customerId\":1,\"type\":\"CREDIT\",\"amount\":500,\"description\":\"Goods\",\"paymentMode\":\"CASH\"}"))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/transactions")
                .param("type", "CREDIT")
                .param("paymentMode", "CASH")
                .param("q", "priya"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].amount").value(500.0));

        // Update transaction
        mockMvc.perform(put("/api/transactions/1")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"amount\":750,\"paymentMode\":\"BANK\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.balance").value(750.0))
            .andExpect(jsonPath("$.transaction.paymentMode").value("BANK"));

        // Export CSV & Backup & Health
        mockMvc.perform(get("/api/export/transactions.csv"))
            .andExpect(status().isOk())
            .andExpect(header().string("Content-Disposition", containsString("transactions.csv")))
            .andExpect(content().string(containsString("Priya Verma")));

        mockMvc.perform(get("/api/export/customers/1/ledger.csv"))
            .andExpect(status().isOk())
            .andExpect(content().string(containsString("750.00")));

        mockMvc.perform(get("/api/backup"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.customerCount").value(1))
            .andExpect(jsonPath("$.transactionCount").value(1));

        mockMvc.perform(get("/api/health"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("UP"));

        // Delete transaction
        mockMvc.perform(delete("/api/transactions/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.balance").value(0.0));

        mockMvc.perform(delete("/api/transactions/999"))
            .andExpect(status().isNotFound());
    }

    @Test
    void returnsCleanErrorsForMissingEntitiesAndMalformedPayloads() throws Exception {
        mockMvc.perform(get("/api/customers/999/ledger"))
            .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/customers/999"))
            .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/transactions")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"customerId\":\"oops\",\"amount\":100}"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.success").value(false));

        mockMvc.perform(post("/api/transactions")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"customerId\":1,\"amount\":\"not-a-number\"}"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.success").value(false));

        mockMvc.perform(post("/api/customers")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{broken json"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.success").value(false));
    }
}
