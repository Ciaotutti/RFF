import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertTraderSchema, insertEmployeeSchema, insertMarketEventSchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Trader routes
  app.get("/api/traders", async (req, res) => {
    try {
      const traders = await storage.getAllTraders();
      res.json(traders);
    } catch (error) {
      console.error("Error fetching traders:", error);
      res.status(500).json({ error: "Failed to fetch traders" });
    }
  });

  app.get("/api/traders/:id", async (req, res) => {
    try {
      const trader = await storage.getTraderById(req.params.id);
      if (!trader) {
        return res.status(404).json({ error: "Trader not found" });
      }
      res.json(trader);
    } catch (error) {
      console.error("Error fetching trader:", error);
      res.status(500).json({ error: "Failed to fetch trader" });
    }
  });

  app.post("/api/traders", async (req, res) => {
    try {
      const validatedData = insertTraderSchema.parse(req.body);
      const trader = await storage.createTrader(validatedData);
      res.status(201).json(trader);
    } catch (error) {
      console.error("Error creating trader:", error);
      res.status(400).json({ error: "Invalid trader data" });
    }
  });

  app.patch("/api/traders/:id", async (req, res) => {
    try {
      const trader = await storage.updateTrader(req.params.id, req.body);
      if (!trader) {
        return res.status(404).json({ error: "Trader not found" });
      }
      res.json(trader);
    } catch (error) {
      console.error("Error updating trader:", error);
      res.status(500).json({ error: "Failed to update trader" });
    }
  });

  app.delete("/api/traders/:id", async (req, res) => {
    try {
      const success = await storage.deleteTrader(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Trader not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting trader:", error);
      res.status(500).json({ error: "Failed to delete trader" });
    }
  });

  app.get("/api/traders/search/:query", async (req, res) => {
    try {
      const traders = await storage.searchTraders(req.params.query);
      res.json(traders);
    } catch (error) {
      console.error("Error searching traders:", error);
      res.status(500).json({ error: "Failed to search traders" });
    }
  });

  // Employee routes
  app.get("/api/traders/:traderId/employees", async (req, res) => {
    try {
      const employees = await storage.getEmployeesByTraderId(req.params.traderId);
      res.json(employees);
    } catch (error) {
      console.error("Error fetching employees:", error);
      res.status(500).json({ error: "Failed to fetch employees" });
    }
  });

  app.post("/api/employees", async (req, res) => {
    try {
      const validatedData = insertEmployeeSchema.parse(req.body);
      const employee = await storage.createEmployee(validatedData);
      res.status(201).json(employee);
    } catch (error) {
      console.error("Error creating employee:", error);
      res.status(400).json({ error: "Invalid employee data" });
    }
  });

  app.patch("/api/employees/:id", async (req, res) => {
    try {
      const employee = await storage.updateEmployee(req.params.id, req.body);
      if (!employee) {
        return res.status(404).json({ error: "Employee not found" });
      }
      res.json(employee);
    } catch (error) {
      console.error("Error updating employee:", error);
      res.status(500).json({ error: "Failed to update employee" });
    }
  });

  app.delete("/api/employees/:id", async (req, res) => {
    try {
      const success = await storage.deleteEmployee(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Employee not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting employee:", error);
      res.status(500).json({ error: "Failed to delete employee" });
    }
  });

  // Market event routes
  app.get("/api/market-events", async (req, res) => {
    try {
      const events = await storage.getAllMarketEvents();
      res.json(events);
    } catch (error) {
      console.error("Error fetching market events:", error);
      res.status(500).json({ error: "Failed to fetch market events" });
    }
  });

  app.get("/api/market-events/:id", async (req, res) => {
    try {
      const event = await storage.getMarketEventById(req.params.id);
      if (!event) {
        return res.status(404).json({ error: "Market event not found" });
      }
      res.json(event);
    } catch (error) {
      console.error("Error fetching market event:", error);
      res.status(500).json({ error: "Failed to fetch market event" });
    }
  });

  app.post("/api/market-events", async (req, res) => {
    try {
      const validatedData = insertMarketEventSchema.parse(req.body);
      const event = await storage.createMarketEvent(validatedData);
      res.status(201).json(event);
    } catch (error) {
      console.error("Error creating market event:", error);
      res.status(400).json({ error: "Invalid market event data" });
    }
  });

  app.patch("/api/market-events/:id", async (req, res) => {
    try {
      const event = await storage.updateMarketEvent(req.params.id, req.body);
      if (!event) {
        return res.status(404).json({ error: "Market event not found" });
      }
      res.json(event);
    } catch (error) {
      console.error("Error updating market event:", error);
      res.status(500).json({ error: "Failed to update market event" });
    }
  });

  app.delete("/api/market-events/:id", async (req, res) => {
    try {
      const success = await storage.deleteMarketEvent(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Market event not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting market event:", error);
      res.status(500).json({ error: "Failed to delete market event" });
    }
  });

  return httpServer;
}
