package com.divyimpex.service;

import com.divyimpex.entity.Worker;
import com.divyimpex.repository.WorkerRepository;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WorkerService {

    private final WorkerRepository workerRepository;

    public WorkerService(WorkerRepository workerRepository) {
        this.workerRepository = workerRepository;
    }

    public List<Worker> getAll() {
        return workerRepository.findAll();
    }

    public Worker getById(String id) {
        return workerRepository.findById(id).orElse(null);
    }

    @Transactional
    public Worker addWorker(Map<String, Object> data) {
        String employeeId = str(data.get("employeeId")).trim();
        String name = str(data.get("name")).trim();
        String phone = cleanPhone(data.get("phone"));

        if (!employeeId.isEmpty()) {
            Optional<Worker> byEmp = workerRepository.findByEmployeeIdIgnoreCase(employeeId);
            if (byEmp.isPresent()) return byEmp.get();
        }
        if (!phone.isEmpty() && !name.isEmpty()) {
            Optional<Worker> byPhoneName = workerRepository.findByPhoneAndNameIgnoreCase(phone, name);
            if (byPhoneName.isPresent()) return byPhoneName.get();
        }

        Worker worker = new Worker();
        String id = str(data.get("id")).trim();
        worker.setId(id.isEmpty() ? "w-" + System.currentTimeMillis() : id);
        if (employeeId.isEmpty()) {
            String ts = String.valueOf(System.currentTimeMillis());
            employeeId = "EMP-" + ts.substring(Math.max(0, ts.length() - 3));
        }
        worker.setEmployeeId(employeeId);
        worker.setName(name);
        String dept = str(data.get("department")).trim();
        worker.setDepartment(dept.isEmpty() ? "General" : dept);
        worker.setPhone(phone);
        String status = str(data.get("status")).trim();
        worker.setStatus(status.isEmpty() ? "ACTIVE" : status);

        return workerRepository.save(worker);
    }

    @Transactional
    public Worker updateWorker(String id, Map<String, Object> data) {
        Worker existing = workerRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Worker not found"));

        if (data.containsKey("employeeId")) existing.setEmployeeId(str(data.get("employeeId")).trim());
        if (data.containsKey("name")) existing.setName(str(data.get("name")).trim());
        if (data.containsKey("department")) existing.setDepartment(str(data.get("department")).trim());
        if (data.containsKey("phone")) existing.setPhone(cleanPhone(data.get("phone")));
        if (data.containsKey("status")) existing.setStatus(str(data.get("status")).trim());

        return workerRepository.save(existing);
    }

    @Transactional
    public Map<String, Object> deleteWorker(String id) {
        boolean exists = workerRepository.existsById(id);
        if (exists) {
            workerRepository.deleteById(id);
        }
        return Map.of("id", id, "deleted", exists);
    }

    private String cleanPhone(Object val) {
        String digits = str(val).replaceAll("\\D", "");
        return digits.length() > 10 ? digits.substring(0, 10) : digits;
    }

    private String str(Object obj) {
        return obj != null ? String.valueOf(obj) : "";
    }
}
