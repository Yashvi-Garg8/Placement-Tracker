package com.Yashvi.PlacementTracker.controller;

import com.Yashvi.PlacementTracker.model.Application;
import com.Yashvi.PlacementTracker.service.ApplicationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/applications")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
public class ApplicationController {

    private final ApplicationService service;

    @GetMapping
    public List<Application> getAll(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search) {
        if (status != null && !status.isEmpty()) return service.filterByStatus(status);
        if (search != null && !search.isEmpty()) return service.searchByCompany(search);
        return service.getAll();
    }

    @PostMapping
    public Application add(@RequestBody Application app) { return service.add(app); }

    @PutMapping("/{id}")
    public Application update(@PathVariable String id, @RequestBody Application app) {
        return service.update(id, app);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable String id) { service.delete(id); }

    @GetMapping("/summary")
    public Map<String, Long> summary() { return service.getStatusSummary(); }
}
