package com.divyimpex.service;

import com.divyimpex.entity.Company;
import com.divyimpex.repository.CompanyRepository;
import com.divyimpex.repository.DiamondRepository;
import com.divyimpex.repository.DispatchRepository;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CompanyService {

    private final CompanyRepository companyRepository;
    private final DiamondRepository diamondRepository;
    private final DispatchRepository dispatchRepository;

    public CompanyService(CompanyRepository companyRepository,
                          DiamondRepository diamondRepository,
                          DispatchRepository dispatchRepository) {
        this.companyRepository = companyRepository;
        this.diamondRepository = diamondRepository;
        this.dispatchRepository = dispatchRepository;
    }

    public List<Company> getAll() {
        return companyRepository.findAll();
    }

    public Company getById(String id) {
        return companyRepository.findById(id).orElse(null);
    }

    @Transactional
    public Company addCompany(Map<String, Object> data) {
        String code = str(data.get("code")).trim().toUpperCase(Locale.ROOT);
        String name = str(data.get("name")).trim();

        if (!code.isEmpty()) {
            Optional<Company> byCode = companyRepository.findByCodeIgnoreCase(code);
            if (byCode.isPresent()) return byCode.get();
        }
        if (!name.isEmpty()) {
            Optional<Company> byName = companyRepository.findByNameIgnoreCase(name);
            if (byName.isPresent()) return byName.get();
        }

        Company company = new Company();
        String id = str(data.get("id")).trim();
        company.setId(id.isEmpty() ? "comp-" + System.currentTimeMillis() : id);
        company.setName(name);
        company.setCode(code);
        company.setContactPerson(str(data.get("contactPerson")).trim());
        company.setPhone(cleanPhone(data.get("phone")));
        company.setEmail(str(data.get("email")).trim());
        String status = str(data.get("status")).trim();
        company.setStatus(status.isEmpty() ? "ACTIVE" : status);
        company.setAddress(str(data.get("address")).trim());

        return companyRepository.save(company);
    }

    @Transactional
    public Company updateCompany(String id, Map<String, Object> data) {
        Company existing = companyRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Company not found"));

        if (data.containsKey("name")) existing.setName(str(data.get("name")).trim());
        if (data.containsKey("code")) existing.setCode(str(data.get("code")).trim().toUpperCase(Locale.ROOT));
        if (data.containsKey("contactPerson")) existing.setContactPerson(str(data.get("contactPerson")).trim());
        if (data.containsKey("phone")) existing.setPhone(cleanPhone(data.get("phone")));
        if (data.containsKey("email")) existing.setEmail(str(data.get("email")).trim());
        if (data.containsKey("status")) existing.setStatus(str(data.get("status")).trim());
        if (data.containsKey("address")) existing.setAddress(str(data.get("address")).trim());

        return companyRepository.save(existing);
    }

    @Transactional
    public Map<String, Object> deleteCompany(String id) {
        Company existing = companyRepository.findById(id).orElse(null);
        if (existing == null) {
            return Map.of("id", id, "deleted", false);
        }

        long diamondCount = diamondRepository.countByCompanyId(id);
        long dispatchCount = dispatchRepository.countByCompanyId(id);

        if (diamondCount > 0 || dispatchCount > 0) {
            throw new IllegalStateException(
                    "Cannot delete company \"" + existing.getName() + "\" because it has "
                            + diamondCount + " diamond(s) and "
                            + dispatchCount + " dispatch record(s) in history. Mark the company as INACTIVE instead."
            );
        }

        companyRepository.deleteById(id);
        return Map.of("id", id, "deleted", true);
    }

    private String cleanPhone(Object val) {
        String digits = str(val).replaceAll("\\D", "");
        return digits.length() > 10 ? digits.substring(0, 10) : digits;
    }

    private String str(Object obj) {
        return obj != null ? String.valueOf(obj) : "";
    }
}
