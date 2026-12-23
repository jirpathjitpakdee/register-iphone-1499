-- CreateTable
CREATE TABLE "register_visits" (
    "id" TEXT NOT NULL,
    "visitId" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "entryPoint" TEXT NOT NULL,
    "source" TEXT,
    "campaignCode" TEXT,
    "visitedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "register_visits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "register_visits_visitId_key" ON "register_visits"("visitId");

-- CreateIndex
CREATE INDEX "register_visits_visitedAt_idx" ON "register_visits"("visitedAt");

-- CreateIndex
CREATE INDEX "register_visits_entryPoint_visitedAt_idx" ON "register_visits"("entryPoint", "visitedAt");

-- CreateIndex
CREATE INDEX "register_visits_visitorId_visitedAt_idx" ON "register_visits"("visitorId", "visitedAt");
