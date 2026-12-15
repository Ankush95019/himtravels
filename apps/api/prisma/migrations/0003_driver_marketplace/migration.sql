CREATE TABLE IF NOT EXISTS "DriverRideOffer" (
  "id" TEXT NOT NULL,
  "driverId" TEXT NOT NULL,
  "fromCity" TEXT NOT NULL,
  "toCity" TEXT NOT NULL,
  "departureAt" TIMESTAMP(3) NOT NULL,
  "vehicleCategory" TEXT NOT NULL,
  "seatsTotal" INTEGER NOT NULL,
  "seatsAvailable" INTEGER NOT NULL,
  "pricePerSeatPaise" INTEGER NOT NULL,
  "isPublished" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DriverRideOffer_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "DriverRideOffer_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "DriverRideOffer_isPublished_departureAt_fromCity_toCity_idx" ON "DriverRideOffer"("isPublished", "departureAt", "fromCity", "toCity");
CREATE INDEX IF NOT EXISTS "DriverRideOffer_driverId_departureAt_idx" ON "DriverRideOffer"("driverId", "departureAt");

CREATE TABLE IF NOT EXISTS "DriverRideBooking" (
  "id" TEXT NOT NULL,
  "offerId" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "seats" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'CONFIRMED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "cancelledAt" TIMESTAMP(3),
  CONSTRAINT "DriverRideBooking_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "DriverRideBooking_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "DriverRideOffer"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "DriverRideBooking_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "DriverRideBooking_offerId_customerId_key" ON "DriverRideBooking"("offerId", "customerId");
CREATE INDEX IF NOT EXISTS "DriverRideBooking_customerId_createdAt_idx" ON "DriverRideBooking"("customerId", "createdAt");
CREATE INDEX IF NOT EXISTS "DriverRideBooking_offerId_status_idx" ON "DriverRideBooking"("offerId", "status");
