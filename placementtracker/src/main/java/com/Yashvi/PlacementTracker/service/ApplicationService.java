package com.Yashvi.PlacementTracker.service;

import com.Yashvi.PlacementTracker.model.Application;
import com.Yashvi.PlacementTracker.repository.ApplicationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ApplicationService {

    private final ApplicationRepository repo;

    public List<Application> getAll() { return repo.findAll(); }

    public Application add(Application app) { return repo.save(app); }

    public Application update(String id, Application updated) {
        updated.setId(id);
        return repo.save(updated);
    }

    public void delete(String id) { repo.deleteById(id); }

    public List<Application> filterByStatus(String status) {
        return repo.findByStatus(status);
    }

    public List<Application> searchByCompany(String company) {
        return repo.findByCompanyContainingIgnoreCase(company);
    }

    public java.util.Map<String, Long> getStatusSummary() {
        return getAll().stream()
                .collect(java.util.stream.Collectors.groupingBy(
                        Application::getStatus, java.util.stream.Collectors.counting()
                ));
    }
}