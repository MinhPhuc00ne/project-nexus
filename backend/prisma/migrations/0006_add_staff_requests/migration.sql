-- CreateEnum
CREATE TYPE "StaffRequestStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'RESOLVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "StaffRequestPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');

-- CreateTable
CREATE TABLE "staff_requests" (
    "id" TEXT NOT NULL,
    "staff_id" TEXT NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "category" VARCHAR(80) NOT NULL,
    "priority" "StaffRequestPriority" NOT NULL DEFAULT 'NORMAL',
    "content" TEXT NOT NULL,
    "status" "StaffRequestStatus" NOT NULL DEFAULT 'PENDING',
    "admin_reply" TEXT,
    "replied_by_id" TEXT,
    "replied_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "staff_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "staff_requests_staff_id_created_at_idx" ON "staff_requests"("staff_id", "created_at");

-- CreateIndex
CREATE INDEX "staff_requests_status_priority_idx" ON "staff_requests"("status", "priority");

-- AddForeignKey
ALTER TABLE "staff_requests" ADD CONSTRAINT "staff_requests_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_requests" ADD CONSTRAINT "staff_requests_replied_by_id_fkey" FOREIGN KEY ("replied_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
