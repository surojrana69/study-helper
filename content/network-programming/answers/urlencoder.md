---
title: x-www-form-urlencoded, URLEncoder and URLDecoder
questions: set-b/b2, 2024-B3
---
> **Definition:** **x-www-form-urlencoded** is the encoding used for form data and URL query strings: letters, digits and `. - * _` stay the same, a space becomes `+`, and every other byte becomes `%` followed by two hex digits. **`URLEncoder.encode()`** applies it; **`URLDecoder.decode()`** reverses it.

**Why:** characters like space, `&`, `=`, `?` and Nepali text have special meaning or aren't allowed in URLs, so they must be encoded.

| Character | Encoded as |
|---|---|
| space | `+` |
| `&` | `%26` |
| `=` | `%3D` |
| `/` | `%2F` |

> **Example:** searching for `java socket & rmi` must become `q=java+socket+%26+rmi`; otherwise the `&` would start a new parameter.

```java
import java.net.URLDecoder;
import java.net.URLEncoder;

public class EncodeDemo {
    public static void main(String[] args) throws Exception {
        String raw = "network programming & java=fun";
        String enc = URLEncoder.encode(raw, "UTF-8");
        System.out.println(enc);
        System.out.println(URLDecoder.decode(enc, "UTF-8"));

        String query = "q=" + URLEncoder.encode("java socket", "UTF-8")
                     + "&college=" + URLEncoder.encode("TU FOHSS", "UTF-8");
        System.out.println("https://example.com/search?" + query);
    }
}
```

> **Line by line:**
> - `URLEncoder.encode(raw, "UTF-8")` — prints `network+programming+%26+java%3Dfun`.
> - `URLDecoder.decode(enc, "UTF-8")` — gives back the original text.
> - `"q=" + URLEncoder.encode("java socket", "UTF-8")` — encode **each value separately**, so our own `=` and `&` stay as separators.
> - The last line prints `https://example.com/search?q=java+socket&college=TU+FOHSS`.

> **Exam takeaways:**
> - Space → `+`, unsafe characters → `%XX`, safe = letters, digits, `. - * _`.
> - Always pass `"UTF-8"`.
> - Encode names and values one by one, then join with `=` and `&`.
