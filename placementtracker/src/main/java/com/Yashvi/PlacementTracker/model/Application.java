package com.Yashvi.PlacementTracker.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDate;

@Data
@Document(collection = "applications")
public class Application {

    @Id
    private String id;
    private String userId; // Isolated by user
    private String company;
    private String role;
    private String status;
    private LocalDate appliedDate;
    private LocalDate deadline; // Target deadline
    private String jobLink;
    private String notes;
}