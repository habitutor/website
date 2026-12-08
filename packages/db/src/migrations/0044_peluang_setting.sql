CREATE TABLE "peluang_setting" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"aktif" boolean DEFAULT false NOT NULL,
	"selisih_aman" integer NOT NULL,
	"selisih_waspada" integer NOT NULL,
	"persen_sangat_ketat" integer NOT NULL,
	"tambahan_sangat_ketat" integer NOT NULL,
	"min_tryout" integer NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
