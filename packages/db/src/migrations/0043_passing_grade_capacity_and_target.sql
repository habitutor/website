CREATE TABLE "student_target_prodi" (
	"user_id" text PRIMARY KEY NOT NULL,
	"program_studi_id" integer NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "program_studi" ADD COLUMN "daya_tampung" integer;--> statement-breakpoint
ALTER TABLE "program_studi" ADD COLUMN "peminat" integer;--> statement-breakpoint
ALTER TABLE "program_studi" ADD COLUMN "sumber" text;--> statement-breakpoint
ALTER TABLE "program_studi" ADD COLUMN "tahun" integer;--> statement-breakpoint
ALTER TABLE "student_target_prodi" ADD CONSTRAINT "student_target_prodi_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_target_prodi" ADD CONSTRAINT "student_target_prodi_program_studi_id_program_studi_id_fk" FOREIGN KEY ("program_studi_id") REFERENCES "public"."program_studi"("id") ON DELETE cascade ON UPDATE no action;