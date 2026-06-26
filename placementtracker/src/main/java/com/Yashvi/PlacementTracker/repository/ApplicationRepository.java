package com.Yashvi.PlacementTracker.repository;

import com.Yashvi.PlacementTracker.model.Application;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface ApplicationRepository extends MongoRepository<Application, String> {
    List<Application> findByStatus(String status);
    List<Application> findByCompanyContainingIgnoreCase(String company);
}