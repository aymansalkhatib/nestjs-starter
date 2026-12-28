import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1798410085902 implements MigrationInterface {
  name = 'Init1798410085902';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "admins" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "is_active" boolean NOT NULL DEFAULT true, "password_hash" character varying(255) NOT NULL, "password_changed_at" TIMESTAMP WITH TIME ZONE, "username" character varying(64) NOT NULL, "first_name" character varying(100) NOT NULL, "last_name" character varying(100) NOT NULL, "phone" character varying(32), "photo_key" character varying(512), CONSTRAINT "uq_admins_username" UNIQUE ("username"), CONSTRAINT "pk_admins" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "cities" ("id" SERIAL NOT NULL, "name_en" character varying(128) NOT NULL, "name_ar" character varying(128) NOT NULL, CONSTRAINT "uq_cities_name_en" UNIQUE ("name_en"), CONSTRAINT "uq_cities_name_ar" UNIQUE ("name_ar"), CONSTRAINT "pk_cities" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "areas" ("id" SERIAL NOT NULL, "city_id" integer NOT NULL, "name_en" character varying(128) NOT NULL, "name_ar" character varying(128) NOT NULL, CONSTRAINT "uq_areas_city_id_name_ar" UNIQUE ("city_id", "name_ar"), CONSTRAINT "uq_areas_city_id_name_en" UNIQUE ("city_id", "name_en"), CONSTRAINT "pk_areas" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "idx_areas_city_id" ON "areas"  ("city_id") `);
    await queryRunner.query(`CREATE TYPE "otp_purpose_enum" AS ENUM('user_login')`);
    await queryRunner.query(
      `CREATE TABLE "otps" ("id" BIGSERIAL NOT NULL, "phone" character varying(32) NOT NULL, "purpose" "otp_purpose_enum" NOT NULL, "code_hash" character varying(64) NOT NULL, "attempts" integer NOT NULL DEFAULT '0', "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "consumed_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "pk_otps" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "idx_otps_created_at" ON "otps"  ("created_at") `);
    await queryRunner.query(
      `CREATE INDEX "idx_otps_phone_purpose_created_at" ON "otps"  ("phone", "purpose", "created_at") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "idx_otps_phone_purpose" ON "otps"  ("phone", "purpose") WHERE consumed_at IS NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "sessions" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "role" character varying(16) NOT NULL, "user_id" integer NOT NULL, "secret_hash" character varying(64) NOT NULL, "refreshed_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "pk_sessions" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_sessions_expires_at" ON "sessions"  ("expires_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_sessions_user_id_role" ON "sessions"  ("user_id", "role") `,
    );
    await queryRunner.query(`CREATE TYPE "gender_enum" AS ENUM('male', 'female')`);
    await queryRunner.query(
      `CREATE TABLE "users" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "is_active" boolean NOT NULL DEFAULT true, "phone" character varying(32) NOT NULL, "first_name" character varying(100), "last_name" character varying(100), "gender" "gender_enum", "birth_date" date, "city_id" integer, "address" character varying(512), "photo_key" character varying(512), "is_profile_completed" boolean NOT NULL DEFAULT false, CONSTRAINT "uq_users_phone" UNIQUE ("phone"), CONSTRAINT "pk_users" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "idx_users_city_id" ON "users"  ("city_id") `);
    await queryRunner.query(
      `CREATE INDEX "idx_users_is_profile_completed" ON "users"  ("is_profile_completed") `,
    );
    await queryRunner.query(
      `ALTER TABLE "areas" ADD CONSTRAINT "fk_areas_city_id" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "fk_users_city_id" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );

    // Backs `ILIKE '%term%'` in UserRepository, which no ordinary index can serve. TypeORM
    // cannot describe an index on an expression, so UserEntity marks it as hand-written.
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm SCHEMA public`);
    // Another project on the same database may have installed it in its own schema.
    const [trgm] = (await queryRunner.query(
      `SELECT extnamespace::regnamespace AS schema FROM pg_extension WHERE extname = 'pg_trgm'`,
    )) as { schema: string }[];
    await queryRunner.query(`
      CREATE INDEX "idx_users_search_trgm" ON "users" USING gin (
        (COALESCE("first_name", '') || ' ' || COALESCE("last_name", '') || ' ' || "phone")
        ${trgm.schema}.gin_trgm_ops
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "idx_users_search_trgm"`);
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "fk_users_city_id"`);
    await queryRunner.query(`ALTER TABLE "areas" DROP CONSTRAINT "fk_areas_city_id"`);
    await queryRunner.query(`DROP INDEX "idx_users_is_profile_completed"`);
    await queryRunner.query(`DROP INDEX "idx_users_city_id"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "gender_enum"`);
    await queryRunner.query(`DROP INDEX "idx_sessions_user_id_role"`);
    await queryRunner.query(`DROP INDEX "idx_sessions_expires_at"`);
    await queryRunner.query(`DROP TABLE "sessions"`);
    await queryRunner.query(`DROP INDEX "idx_otps_phone_purpose"`);
    await queryRunner.query(`DROP INDEX "idx_otps_phone_purpose_created_at"`);
    await queryRunner.query(`DROP INDEX "idx_otps_created_at"`);
    await queryRunner.query(`DROP TABLE "otps"`);
    await queryRunner.query(`DROP TYPE "otp_purpose_enum"`);
    await queryRunner.query(`DROP INDEX "idx_areas_city_id"`);
    await queryRunner.query(`DROP TABLE "areas"`);
    await queryRunner.query(`DROP TABLE "cities"`);
    await queryRunner.query(`DROP TABLE "admins"`);
  }
}
