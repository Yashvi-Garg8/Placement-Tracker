package com.Yashvi.PlacementTracker.service;

import com.Yashvi.PlacementTracker.model.Application;
import com.Yashvi.PlacementTracker.repository.ApplicationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ApplicationService {

    private final ApplicationRepository repo;
    private final MongoTemplate mongoTemplate;

    public List<Application> getApplications(String userId, String status, String search, String sortParam) {
        Query query = new Query();
        query.addCriteria(Criteria.where("userId").is(userId));

        if (status != null && !status.trim().isEmpty()) {
            query.addCriteria(Criteria.where("status").is(status.trim()));
        }

        if (search != null && !search.trim().isEmpty()) {
            query.addCriteria(Criteria.where("company").regex(search.trim(), "i"));
        }

        if (sortParam != null && !sortParam.trim().isEmpty()) {
            switch (sortParam.trim()) {
                case "date-desc":
                    query.with(Sort.by(Sort.Direction.DESC, "appliedDate"));
                    break;
                case "date-asc":
                    query.with(Sort.by(Sort.Direction.ASC, "appliedDate"));
                    break;
                case "company":
                    query.with(Sort.by(Sort.Direction.ASC, "company"));
                    break;
                case "deadline":
                    query.with(Sort.by(Sort.Direction.ASC, "deadline"));
                    break;
                default:
                    query.with(Sort.by(Sort.Direction.DESC, "appliedDate"));
                    break;
            }
        } else {
            query.with(Sort.by(Sort.Direction.DESC, "appliedDate"));
        }

        return mongoTemplate.find(query, Application.class);
    }

    public Application add(String userId, Application app) {
        app.setUserId(userId);
        if (app.getStatus() == null || app.getStatus().isEmpty()) {
            app.setStatus("Applied");
        }
        return repo.save(app);
    }

    public Application update(String userId, String id, Application updated) {
        Application existing = repo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Application not found"));

        if (!userId.equals(existing.getUserId())) {
            throw new SecurityException("Unauthorized to modify this application");
        }

        String currentStatus = existing.getStatus();
        String nextStatus = updated.getStatus();

        if (nextStatus != null && !nextStatus.equals(currentStatus)) {
            if (!isValidTransition(currentStatus, nextStatus)) {
                throw new IllegalArgumentException("Invalid status transition from " + currentStatus + " to " + nextStatus);
            }
        }

        updated.setId(id);
        updated.setUserId(userId);
        return repo.save(updated);
    }

    public void delete(String userId, String id) {
        Application existing = repo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Application not found"));

        if (!userId.equals(existing.getUserId())) {
            throw new SecurityException("Unauthorized to delete this application");
        }

        repo.deleteById(id);
    }

    public Map<String, Long> getStatusSummary(String userId) {
        List<Application> apps = getApplications(userId, null, null, null);
        Map<String, Long> summary = apps.stream()
                .collect(Collectors.groupingBy(
                        Application::getStatus, Collectors.counting()
                ));
        
        List<String> stages = List.of("Applied", "OA", "Interview", "Offer", "Rejected");
        for (String stage : stages) {
            summary.putIfAbsent(stage, 0L);
        }
        return summary;
    }

    private boolean isValidTransition(String current, String next) {
        if (current == null || next == null) return false;
        if (current.equals(next)) return true;
        if (next.equals("Rejected")) return true;

        switch (current) {
            case "Applied":
                return next.equals("OA") || next.equals("Interview") || next.equals("Offer");
            case "OA":
                return next.equals("Interview") || next.equals("Offer");
            case "Interview":
                return next.equals("Offer");
            case "Offer":
                return false;
            case "Rejected":
                return false;
            default:
                return false;
        }
    }
}