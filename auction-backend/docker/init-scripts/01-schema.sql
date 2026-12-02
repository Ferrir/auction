-- Auction Database Schema
-- Run this script to initialize the database

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    avatar_url VARCHAR(500),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enum types
CREATE TYPE auction_status AS ENUM ('DRAFT', 'OPEN', 'CLOSED', 'FINISHED', 'CANCELLED');
CREATE TYPE bid_status AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'OUTBID', 'WITHDRAWN');

-- Auctions table
CREATE TABLE auctions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    starting_price DECIMAL(19, 4) NOT NULL CHECK (starting_price > 0),
    current_price DECIMAL(19, 4) NOT NULL CHECK (current_price >= 0),
    reserve_price DECIMAL(19, 4) CHECK (reserve_price >= 0),
    min_bid_increment DECIMAL(19, 4) NOT NULL DEFAULT 1.00 CHECK (min_bid_increment > 0),
    status auction_status NOT NULL DEFAULT 'DRAFT',
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    seller_id UUID NOT NULL REFERENCES users(id),
    winner_id UUID REFERENCES users(id),
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT valid_time_range CHECK (end_time > start_time),
    CONSTRAINT valid_reserve CHECK (reserve_price IS NULL OR reserve_price >= starting_price)
);

-- Bids table
CREATE TABLE bids (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auction_id UUID NOT NULL REFERENCES auctions(id) ON DELETE CASCADE,
    bidder_id UUID NOT NULL REFERENCES users(id),
    amount DECIMAL(19, 4) NOT NULL CHECK (amount > 0),
    status bid_status NOT NULL DEFAULT 'PENDING',
    auction_version BIGINT NOT NULL,
    placed_at TIMESTAMPTZ DEFAULT NOW(),
    confirmed_at TIMESTAMPTZ,
    rejected_reason VARCHAR(500),

    CONSTRAINT unique_bid_per_auction_per_user_per_version
        UNIQUE (auction_id, bidder_id, auction_version)
);

-- Auction status history table
CREATE TABLE auction_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auction_id UUID NOT NULL REFERENCES auctions(id) ON DELETE CASCADE,
    old_status auction_status,
    new_status auction_status NOT NULL,
    changed_by UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ DEFAULT NOW(),
    reason VARCHAR(500)
);

-- Indexes for performance
CREATE INDEX idx_auctions_status ON auctions(status);
CREATE INDEX idx_auctions_seller ON auctions(seller_id);
CREATE INDEX idx_auctions_time_range ON auctions(start_time, end_time);
CREATE INDEX idx_auctions_status_time ON auctions(status, end_time);

CREATE INDEX idx_bids_auction ON bids(auction_id, placed_at DESC);
CREATE INDEX idx_bids_bidder ON bids(bidder_id);
CREATE INDEX idx_bids_auction_version ON bids(auction_id, auction_version);

CREATE INDEX idx_status_history_auction ON auction_status_history(auction_id, changed_at DESC);

-- Trigger function for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_auctions_updated_at
    BEFORE UPDATE ON auctions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function for status transition with validation
CREATE OR REPLACE FUNCTION transition_auction_status(
    p_auction_id UUID,
    p_new_status auction_status,
    p_changed_by UUID,
    p_reason VARCHAR(500)
) RETURNS VOID AS $$
DECLARE
    v_old_status auction_status;
BEGIN
    SELECT status INTO v_old_status FROM auctions WHERE id = p_auction_id FOR UPDATE;

    IF v_old_status = p_new_status THEN
        RETURN;
    END IF;

    CASE
        WHEN v_old_status = 'DRAFT' AND p_new_status NOT IN ('OPEN', 'CANCELLED') THEN
            RAISE EXCEPTION 'Invalid transition from DRAFT to %', p_new_status;
        WHEN v_old_status = 'OPEN' AND p_new_status NOT IN ('CLOSED', 'CANCELLED') THEN
            RAISE EXCEPTION 'Invalid transition from OPEN to %', p_new_status;
        WHEN v_old_status = 'CLOSED' AND p_new_status != 'FINISHED' THEN
            RAISE EXCEPTION 'Invalid transition from CLOSED to %', p_new_status;
        WHEN v_old_status IN ('FINISHED', 'CANCELLED') THEN
            RAISE EXCEPTION 'Cannot transition from terminal state %', v_old_status;
    END CASE;

    UPDATE auctions
    SET status = p_new_status, updated_at = NOW()
    WHERE id = p_auction_id;

    INSERT INTO auction_status_history (auction_id, old_status, new_status, changed_by, reason)
    VALUES (p_auction_id, v_old_status, p_new_status, p_changed_by, p_reason);
END;
$$ LANGUAGE plpgsql;

-- Row Level Security
ALTER TABLE auctions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view open auctions" ON auctions
    FOR SELECT USING (status IN ('OPEN', 'CLOSED', 'FINISHED'));

CREATE POLICY "Sellers can manage their auctions" ON auctions
    FOR ALL USING (seller_id = auth.uid());

CREATE POLICY "Users can view bids on auctions they participate" ON bids
    FOR SELECT USING (
        auction_id IN (SELECT id FROM auctions WHERE status IN ('OPEN', 'CLOSED', 'FINISHED'))
        OR bidder_id = auth.uid()
    );

CREATE POLICY "Authenticated users can place bids" ON bids
    FOR INSERT WITH CHECK (bidder_id = auth.uid());

CREATE POLICY "Users can view own profile" ON users
    FOR SELECT USING (id = auth.uid());