package media

import (
	"bytes"
	"image"
	"image/color"
	"image/jpeg"
	"image/png"
	"strings"
	"testing"
)

func solidPNG(t *testing.T, w, h int) []byte {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, w, h))
	for y := 0; y < h; y++ {
		for x := 0; x < w; x++ {
			img.Set(x, y, color.RGBA{R: uint8(x % 256), G: uint8(y % 256), B: 128, A: 255})
		}
	}
	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

func solidJPEG(t *testing.T, w, h int) []byte {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, w, h))
	for y := 0; y < h; y++ {
		for x := 0; x < w; x++ {
			img.Set(x, y, color.RGBA{R: 200, G: uint8(x % 256), B: uint8(y % 256), A: 255})
		}
	}
	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, img, &jpeg.Options{Quality: 80}); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

func decodeSize(t *testing.T, data []byte) (int, int) {
	t.Helper()
	cfg, _, err := image.DecodeConfig(bytes.NewReader(data))
	if err != nil {
		t.Fatalf("decode generated variant: %v", err)
	}
	return cfg.Width, cfg.Height
}

func TestResizeImageKeepsAspectAndFormat(t *testing.T) {
	source := solidPNG(t, 800, 400)
	src, _, err := image.Decode(bytes.NewReader(source))
	if err != nil {
		t.Fatal(err)
	}
	out, mime, err := resizeImage(src, 320, source, "image/png")
	if err != nil {
		t.Fatal(err)
	}
	if mime != "image/png" {
		t.Fatalf("mime = %q, want image/png", mime)
	}
	if w, h := decodeSize(t, out); w != 320 || h != 160 {
		t.Fatalf("size = %dx%d, want 320x160", w, h)
	}
}

func TestResizeImageEncodesJPEG(t *testing.T) {
	source := solidJPEG(t, 640, 480)
	src, _, err := image.Decode(bytes.NewReader(source))
	if err != nil {
		t.Fatal(err)
	}
	out, mime, err := resizeImage(src, 160, source, "image/jpeg")
	if err != nil {
		t.Fatal(err)
	}
	if mime != "image/jpeg" {
		t.Fatalf("mime = %q, want image/jpeg", mime)
	}
	if w, h := decodeSize(t, out); w != 160 || h != 120 {
		t.Fatalf("size = %dx%d, want 160x120", w, h)
	}
	cfg, format, err := image.DecodeConfig(bytes.NewReader(out))
	if err != nil || cfg.Width != 160 || format != "jpeg" {
		t.Fatalf("variant is not a decodable jpeg: format=%q err=%v", format, err)
	}
}

func TestResizeImageNeverUpscales(t *testing.T) {
	source := solidPNG(t, 100, 50)
	src, _, err := image.Decode(bytes.NewReader(source))
	if err != nil {
		t.Fatal(err)
	}
	out, mime, err := resizeImage(src, 640, source, "image/png")
	if err != nil {
		t.Fatal(err)
	}
	if mime != "image/png" {
		t.Fatalf("mime = %q, want image/png", mime)
	}
	if !bytes.Equal(out, source) {
		t.Fatal("narrow source should be returned unchanged")
	}
}

func TestVariantKeyAndExt(t *testing.T) {
	if got := variantKey("abc12345", 320, ".jpg"); got != "variants/abc12345-w320.jpg" {
		t.Fatalf("variantKey = %q", got)
	}
	cases := map[string]string{
		"image/png":  ".png",
		"image/gif":  ".png",
		"image/jpeg": ".jpg",
		"image/webp": ".jpg",
	}
	for mime, want := range cases {
		if got := variantExt(mime); got != want {
			t.Fatalf("variantExt(%q) = %q, want %q", mime, got, want)
		}
	}
}

func TestReadLimited(t *testing.T) {
	data, err := readLimited(strings.NewReader("0123456789"), 10)
	if err != nil || string(data) != "0123456789" {
		t.Fatalf("at limit: data=%q err=%v", data, err)
	}
	if _, err := readLimited(strings.NewReader("0123456789A"), 10); err == nil {
		t.Fatal("expected overflow error")
	}
}

func TestTokenPattern(t *testing.T) {
	for _, token := range []string{"abc12345", strings.Repeat("A", 64)} {
		if !tokenPattern.MatchString(token) {
			t.Fatalf("%q should be accepted", token)
		}
	}
	for _, token := range []string{"short", "../etc/passwd", strings.Repeat("a", 65), "has space"} {
		if tokenPattern.MatchString(token) {
			t.Fatalf("%q should be rejected", token)
		}
	}
}
