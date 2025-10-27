CREATE TABLE "todo" (
	"id" uuid PRIMARY KEY NOT NULL,
	"text" text NOT NULL,
	"status" boolean DEFAULT false NOT NULL
);
