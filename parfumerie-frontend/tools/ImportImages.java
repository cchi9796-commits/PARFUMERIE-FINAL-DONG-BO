import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Stream;

/**
 * Nhập ảnh thật cho sản phẩm hàng loạt.
 *
 * Cách dùng (chạy trong thư mục frontend, cần JDK 11 trở lên):
 *   java tools/ImportImages.java
 *
 * Công cụ đọc tools/perfumes.csv, tìm trong images/products/ các file ảnh đặt tên theo quy ước
 * "<slug>.jpg" (hoặc .jpeg / .png / .webp), rồi ghi ra tools/update-images.sql.
 * Chạy file SQL đó trong MySQL để đổi ảnh chính của mọi dung tích của mùi hương tương ứng.
 * Ảnh thứ hai (thẻ nốt hương) giữ nguyên.
 */
public class ImportImages {
    static final String[] EXT = {"jpg", "jpeg", "png", "webp"};
    static final String PHOTO_DIR = "images/products";

    public static void main(String[] args) throws IOException {
        Path csv = Path.of(args.length > 0 ? args[0] : "tools/perfumes.csv");
        Path out = Path.of(args.length > 1 ? args[1] : "tools/update-images.sql");
        Path dir = Path.of(PHOTO_DIR);
        if (!Files.isDirectory(dir) || !Files.exists(csv)) {
            System.err.println("Hay chay lenh trong thu muc frontend (noi co images/ va tools/).");
            System.exit(1);
        }

        List<String> sql = new ArrayList<>();
        sql.add("-- Tạo bởi tools/ImportImages.java. Chạy SAU khi đã nạp parfumerie-database.sql");
        sql.add("SET NAMES utf8mb4;");
        sql.add("USE parfumerie;");
        sql.add("");

        List<String> missing = new ArrayList<>();
        Set<String> used = new HashSet<>();
        int found = 0;
        List<String> lines = Files.readAllLines(csv, StandardCharsets.UTF_8);
        for (int i = 1; i < lines.size(); i++) {
            if (lines.get(i).isBlank()) continue;
            List<String> c = parseCsvLine(lines.get(i));
            String slug = c.get(0), name = c.get(2);
            String file = findPhoto(dir, slug);
            if (file == null) {
                missing.add(slug);
                continue;
            }
            used.add(file.toLowerCase(Locale.ROOT));
            found++;
            sql.add("UPDATE product_images i JOIN products p ON p.id = i.product_id");
            sql.add("   SET i.image_url = '" + PHOTO_DIR + "/" + esc(file) + "'");
            sql.add(" WHERE i.is_primary = TRUE AND p.name = '" + esc(name) + "';");
        }
        Files.write(out, sql, StandardCharsets.UTF_8);

        // Ảnh đặt sai tên (không khớp slug nào, không phải svg có sẵn)
        List<String> unmatched = new ArrayList<>();
        try (Stream<Path> s = Files.list(dir)) {
            s.map(p -> p.getFileName().toString()).sorted().forEach(f -> {
                String l = f.toLowerCase(Locale.ROOT);
                boolean isPhoto = false;
                for (String e : EXT) if (l.endsWith("." + e)) isPhoto = true;
                if (isPhoto && !used.contains(l)) unmatched.add(f);
            });
        }

        int total = lines.size() - 1;
        System.out.println("Da tim thay anh cho " + found + "/" + total + " mui huong -> " + out);
        if (!unmatched.isEmpty()) {
            System.out.println("\nAnh KHONG khop ten mui huong nao (kiem tra lai ten file):");
            unmatched.forEach(f -> System.out.println("  - " + f));
        }
        if (found < total) {
            System.out.println("\nCon " + missing.size() + " mui chua co anh rieng (van dung anh minh hoa hien tai):");
            missing.forEach(m -> System.out.println("  " + m));
        }
    }

    static String findPhoto(Path dir, String slug) throws IOException {
        for (String e : EXT) {
            try (Stream<Path> s = Files.list(dir)) {
                String want = (slug + "." + e).toLowerCase(Locale.ROOT);
                var hit = s.map(p -> p.getFileName().toString())
                        .filter(f -> f.toLowerCase(Locale.ROOT).equals(want)).findFirst();
                if (hit.isPresent()) return hit.get();
            }
        }
        return null;
    }

    static String esc(String s) {
        return s.replace("\\", "\\\\").replace("'", "''");
    }

    /** Đọc 1 dòng CSV có hỗ trợ dấu ngoặc kép. */
    static List<String> parseCsvLine(String line) {
        List<String> r = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        boolean q = false;
        for (int i = 0; i < line.length(); i++) {
            char ch = line.charAt(i);
            if (q) {
                if (ch == '"' && i + 1 < line.length() && line.charAt(i + 1) == '"') { cur.append('"'); i++; }
                else if (ch == '"') q = false;
                else cur.append(ch);
            } else if (ch == '"') q = true;
            else if (ch == ',') { r.add(cur.toString()); cur.setLength(0); }
            else cur.append(ch);
        }
        r.add(cur.toString());
        return r;
    }
}
