package com.Yashvi.PlacementTracker.controller;

import com.Yashvi.PlacementTracker.model.Application;
import com.Yashvi.PlacementTracker.service.ApplicationService;
import com.Yashvi.PlacementTracker.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.PrintWriter;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/applications")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
public class ApplicationController {

    private final ApplicationService service;

    @GetMapping
    public ResponseEntity<?> getAll(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String sort) {
        String userId = SecurityUtils.getCurrentUserEmail();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }
        return ResponseEntity.ok(service.getApplications(userId, status, search, sort));
    }

    @PostMapping
    public ResponseEntity<?> add(@RequestBody Application app) {
        String userId = SecurityUtils.getCurrentUserEmail();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }
        return ResponseEntity.ok(service.add(userId, app));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable String id, @RequestBody Application app) {
        String userId = SecurityUtils.getCurrentUserEmail();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }
        try {
            return ResponseEntity.ok(service.update(userId, id, app));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable String id) {
        String userId = SecurityUtils.getCurrentUserEmail();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }
        try {
            service.delete(userId, id);
            return ResponseEntity.ok(Map.of("message", "Application deleted successfully"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/summary")
    public ResponseEntity<?> summary() {
        String userId = SecurityUtils.getCurrentUserEmail();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }
        return ResponseEntity.ok(service.getStatusSummary(userId));
    }

    @GetMapping("/export")
    public void exportCsv(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String sort,
            HttpServletResponse response) throws IOException {
        
        String userId = SecurityUtils.getCurrentUserEmail();
        if (userId == null) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Unauthorized");
            return;
        }

        List<Application> apps = service.getApplications(userId, status, search, sort);

        response.setContentType("text/csv");
        response.setHeader("Content-Disposition", "attachment; filename=applications.csv");

        PrintWriter writer = response.getWriter();
        writer.println("Company,Role,Status,Applied Date,Deadline,Job Link,Notes");

        for (Application app : apps) {
            writer.printf("\"%s\",\"%s\",\"%s\",%s,%s,\"%s\",\"%s\"%n",
                    escapeCsv(app.getCompany()),
                    escapeCsv(app.getRole()),
                    escapeCsv(app.getStatus()),
                    app.getAppliedDate() != null ? app.getAppliedDate().toString() : "",
                    app.getDeadline() != null ? app.getDeadline().toString() : "",
                    escapeCsv(app.getJobLink()),
                    escapeCsv(app.getNotes())
            );
        }
    }



    private String escapeCsv(String value) {
        if (value == null) return "";
        return value.replace("\"", "\"\"");
    }
}
