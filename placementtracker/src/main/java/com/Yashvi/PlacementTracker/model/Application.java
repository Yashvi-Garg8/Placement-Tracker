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
    private String company;
    private String role;
    private String status;
    private String jobLink;
    private LocalDate appliedDate;
    private String notes;
}