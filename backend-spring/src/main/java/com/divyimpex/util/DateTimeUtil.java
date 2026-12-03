package com.divyimpex.util;

import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class DateTimeUtil {

    private static final DateTimeFormatter DATE_STR_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter TIME_STR_FMT = DateTimeFormatter.ofPattern("hh:mm a", Locale.ENGLISH);
    private static final DateTimeFormatter ISO_DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd", Locale.ENGLISH);

    private final ZoneId zoneId;

    public DateTimeUtil(@Value("${app.timezone:Asia/Kolkata}") String timezone) {
        this.zoneId = ZoneId.of(timezone);
    }

    public FormattedTime now() {
        ZonedDateTime zdt = ZonedDateTime.now(zoneId);
        return new FormattedTime(
                zdt.format(DATE_STR_FMT),
                zdt.format(TIME_STR_FMT),
                zdt.format(ISO_DATE_FMT)
        );
    }

    public record FormattedTime(String dateStr, String timeStr, String isoDate) {}
}
