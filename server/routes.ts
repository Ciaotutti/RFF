import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertTraderSchema, insertEmployeeSchema, insertMarketEventSchema, insertMarketSchema, insertTraderMarketInvitationSchema, insertMarketCategorySchema, insertTraderCategoryAccessSchema, insertStallSchema, insertMessageTemplateSchema, insertMessageSchema, insertTraderApplicationSchema } from "@shared/schema";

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

  // Market categories routes (market brands/venues)
  app.get("/api/market-categories", async (req, res) => {
    try {
      const categories = await storage.getAllMarketCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching market categories:", error);
      res.status(500).json({ error: "Failed to fetch market categories" });
    }
  });

  app.get("/api/market-categories/:id", async (req, res) => {
    try {
      const category = await storage.getMarketCategoryById(req.params.id);
      if (!category) {
        return res.status(404).json({ error: "Market category not found" });
      }
      res.json(category);
    } catch (error) {
      console.error("Error fetching market category:", error);
      res.status(500).json({ error: "Failed to fetch market category" });
    }
  });

  app.post("/api/market-categories", async (req, res) => {
    try {
      const validatedData = insertMarketCategorySchema.parse(req.body);
      const category = await storage.createMarketCategory(validatedData);
      res.status(201).json(category);
    } catch (error) {
      console.error("Error creating market category:", error);
      res.status(400).json({ error: "Invalid market category data" });
    }
  });

  app.patch("/api/market-categories/:id", async (req, res) => {
    try {
      const category = await storage.updateMarketCategory(req.params.id, req.body);
      if (!category) {
        return res.status(404).json({ error: "Market category not found" });
      }
      res.json(category);
    } catch (error) {
      console.error("Error updating market category:", error);
      res.status(500).json({ error: "Failed to update market category" });
    }
  });

  app.delete("/api/market-categories/:id", async (req, res) => {
    try {
      const success = await storage.deleteMarketCategory(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Market category not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting market category:", error);
      res.status(500).json({ error: "Failed to delete market category" });
    }
  });

  // Markets routes (new unified system)
  app.get("/api/markets", async (req, res) => {
    try {
      const allMarkets = await storage.getAllMarkets();
      res.json(allMarkets);
    } catch (error) {
      console.error("Error fetching markets:", error);
      res.status(500).json({ error: "Failed to fetch markets" });
    }
  });

  app.get("/api/markets/:id", async (req, res) => {
    try {
      const market = await storage.getMarketById(req.params.id);
      if (!market) {
        return res.status(404).json({ error: "Market not found" });
      }
      res.json(market);
    } catch (error) {
      console.error("Error fetching market:", error);
      res.status(500).json({ error: "Failed to fetch market" });
    }
  });

  app.get("/api/markets/organiser/:organiserId", async (req, res) => {
    try {
      const organiserMarkets = await storage.getMarketsByOrganiserId(req.params.organiserId);
      res.json(organiserMarkets);
    } catch (error) {
      console.error("Error fetching organiser markets:", error);
      res.status(500).json({ error: "Failed to fetch organiser markets" });
    }
  });

  app.get("/api/markets/trader/:traderId", async (req, res) => {
    try {
      const traderMarkets = await storage.getMarketsForTrader(req.params.traderId);
      res.json(traderMarkets);
    } catch (error) {
      console.error("Error fetching trader markets:", error);
      res.status(500).json({ error: "Failed to fetch trader markets" });
    }
  });

  app.post("/api/markets", async (req, res) => {
    try {
      const validatedData = insertMarketSchema.parse(req.body);
      const market = await storage.createMarket(validatedData);
      res.status(201).json(market);
    } catch (error) {
      console.error("Error creating market:", error);
      res.status(400).json({ error: "Invalid market data" });
    }
  });

  app.patch("/api/markets/:id", async (req, res) => {
    try {
      const market = await storage.updateMarket(req.params.id, req.body);
      if (!market) {
        return res.status(404).json({ error: "Market not found" });
      }
      res.json(market);
    } catch (error) {
      console.error("Error updating market:", error);
      res.status(500).json({ error: "Failed to update market" });
    }
  });

  app.delete("/api/markets/:id", async (req, res) => {
    try {
      const success = await storage.deleteMarket(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Market not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting market:", error);
      res.status(500).json({ error: "Failed to delete market" });
    }
  });

  // Trader market invitations routes
  app.get("/api/invitations/market/:marketId", async (req, res) => {
    try {
      const invitations = await storage.getInvitationsByMarketId(req.params.marketId);
      res.json(invitations);
    } catch (error) {
      console.error("Error fetching market invitations:", error);
      res.status(500).json({ error: "Failed to fetch market invitations" });
    }
  });

  app.get("/api/invitations/trader/:traderId", async (req, res) => {
    try {
      const invitations = await storage.getInvitationsByTraderId(req.params.traderId);
      res.json(invitations);
    } catch (error) {
      console.error("Error fetching trader invitations:", error);
      res.status(500).json({ error: "Failed to fetch trader invitations" });
    }
  });

  app.post("/api/invitations", async (req, res) => {
    try {
      const validatedData = insertTraderMarketInvitationSchema.parse(req.body);
      const invitation = await storage.createInvitation(validatedData);
      res.status(201).json(invitation);
    } catch (error) {
      console.error("Error creating invitation:", error);
      res.status(400).json({ error: "Invalid invitation data" });
    }
  });

  app.patch("/api/invitations/:id", async (req, res) => {
    try {
      const invitation = await storage.updateInvitation(req.params.id, req.body);
      if (!invitation) {
        return res.status(404).json({ error: "Invitation not found" });
      }
      res.json(invitation);
    } catch (error) {
      console.error("Error updating invitation:", error);
      res.status(500).json({ error: "Failed to update invitation" });
    }
  });

  app.delete("/api/invitations/:id", async (req, res) => {
    try {
      const success = await storage.deleteInvitation(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Invitation not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting invitation:", error);
      res.status(500).json({ error: "Failed to delete invitation" });
    }
  });

  app.delete("/api/invitations/trader/:traderId/market/:marketId", async (req, res) => {
    try {
      const success = await storage.deleteInvitationByTraderAndMarket(req.params.traderId, req.params.marketId);
      if (!success) {
        return res.status(404).json({ error: "Invitation not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting invitation:", error);
      res.status(500).json({ error: "Failed to delete invitation" });
    }
  });

  // Market categories routes
  app.get("/api/categories", async (req, res) => {
    try {
      const categories = await storage.getAllMarketCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  app.get("/api/categories/:id", async (req, res) => {
    try {
      const category = await storage.getMarketCategoryById(req.params.id);
      if (!category) {
        return res.status(404).json({ error: "Category not found" });
      }
      res.json(category);
    } catch (error) {
      console.error("Error fetching category:", error);
      res.status(500).json({ error: "Failed to fetch category" });
    }
  });

  app.post("/api/categories", async (req, res) => {
    try {
      const validatedData = insertMarketCategorySchema.parse(req.body);
      const category = await storage.createMarketCategory(validatedData);
      res.status(201).json(category);
    } catch (error) {
      console.error("Error creating category:", error);
      res.status(400).json({ error: "Invalid category data" });
    }
  });

  // Trader category access routes
  app.get("/api/category-access", async (req, res) => {
    try {
      res.set('Cache-Control', 'no-store');
      const access = await storage.getAllCategoryAccess();
      res.json(access);
    } catch (error) {
      console.error("Error fetching all category access:", error);
      res.status(500).json({ error: "Failed to fetch category access" });
    }
  });

  app.get("/api/category-access/trader/:traderId", async (req, res) => {
    try {
      res.set('Cache-Control', 'no-store');
      const access = await storage.getCategoryAccessByTraderId(req.params.traderId);
      res.json(access);
    } catch (error) {
      console.error("Error fetching trader category access:", error);
      res.status(500).json({ error: "Failed to fetch trader category access" });
    }
  });

  app.get("/api/category-access/category/:categoryId", async (req, res) => {
    try {
      const access = await storage.getCategoryAccessByCategoryId(req.params.categoryId);
      res.json(access);
    } catch (error) {
      console.error("Error fetching category traders:", error);
      res.status(500).json({ error: "Failed to fetch category traders" });
    }
  });

  app.get("/api/categories/trader/:traderId", async (req, res) => {
    try {
      const categories = await storage.getCategoriesForTrader(req.params.traderId);
      res.json(categories);
    } catch (error) {
      console.error("Error fetching trader categories:", error);
      res.status(500).json({ error: "Failed to fetch trader categories" });
    }
  });

  app.post("/api/category-access", async (req, res) => {
    try {
      const validatedData = insertTraderCategoryAccessSchema.parse(req.body);
      const access = await storage.createCategoryAccess(validatedData);
      res.status(201).json(access);
    } catch (error) {
      console.error("Error creating category access:", error);
      res.status(400).json({ error: "Invalid category access data" });
    }
  });

  app.delete("/api/category-access/trader/:traderId/category/:categoryId", async (req, res) => {
    try {
      const success = await storage.deleteCategoryAccess(req.params.traderId, req.params.categoryId);
      if (!success) {
        return res.status(404).json({ error: "Category access not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting category access:", error);
      res.status(500).json({ error: "Failed to delete category access" });
    }
  });

  // Stall routes
  app.get("/api/stalls/category/:categoryId", async (req, res) => {
    try {
      res.set('Cache-Control', 'no-store');
      const stallsList = await storage.getStallsByCategoryId(req.params.categoryId);
      res.json(stallsList);
    } catch (error) {
      console.error("Error fetching stalls:", error);
      res.status(500).json({ error: "Failed to fetch stalls" });
    }
  });

  app.get("/api/stalls/:id", async (req, res) => {
    try {
      const stall = await storage.getStallById(req.params.id);
      if (!stall) {
        return res.status(404).json({ error: "Stall not found" });
      }
      res.json(stall);
    } catch (error) {
      console.error("Error fetching stall:", error);
      res.status(500).json({ error: "Failed to fetch stall" });
    }
  });

  app.post("/api/stalls", async (req, res) => {
    try {
      const validatedData = insertStallSchema.parse(req.body);
      const stall = await storage.createStall(validatedData);
      res.status(201).json(stall);
    } catch (error) {
      console.error("Error creating stall:", error);
      res.status(400).json({ error: "Invalid stall data" });
    }
  });

  app.patch("/api/stalls/:id", async (req, res) => {
    try {
      const updateSchema = insertStallSchema.partial();
      const validatedData = updateSchema.parse(req.body);
      const stall = await storage.updateStall(req.params.id, validatedData);
      if (!stall) {
        return res.status(404).json({ error: "Stall not found" });
      }
      res.json(stall);
    } catch (error) {
      console.error("Error updating stall:", error);
      res.status(400).json({ error: "Invalid stall data" });
    }
  });

  app.delete("/api/stalls/:id", async (req, res) => {
    try {
      const success = await storage.deleteStall(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Stall not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting stall:", error);
      res.status(500).json({ error: "Failed to delete stall" });
    }
  });

  // Message template routes
  app.get("/api/message-templates", async (req, res) => {
    try {
      const templates = await storage.getAllMessageTemplates();
      res.json(templates);
    } catch (error) {
      console.error("Error fetching message templates:", error);
      res.status(500).json({ error: "Failed to fetch message templates" });
    }
  });

  app.get("/api/message-templates/:id", async (req, res) => {
    try {
      const template = await storage.getMessageTemplateById(req.params.id);
      if (!template) {
        return res.status(404).json({ error: "Message template not found" });
      }
      res.json(template);
    } catch (error) {
      console.error("Error fetching message template:", error);
      res.status(500).json({ error: "Failed to fetch message template" });
    }
  });

  app.post("/api/message-templates", async (req, res) => {
    try {
      const validatedData = insertMessageTemplateSchema.parse(req.body);
      const template = await storage.createMessageTemplate(validatedData);
      res.status(201).json(template);
    } catch (error) {
      console.error("Error creating message template:", error);
      res.status(400).json({ error: "Invalid message template data" });
    }
  });

  app.patch("/api/message-templates/:id", async (req, res) => {
    try {
      const template = await storage.updateMessageTemplate(req.params.id, req.body);
      if (!template) {
        return res.status(404).json({ error: "Message template not found" });
      }
      res.json(template);
    } catch (error) {
      console.error("Error updating message template:", error);
      res.status(500).json({ error: "Failed to update message template" });
    }
  });

  app.delete("/api/message-templates/:id", async (req, res) => {
    try {
      const success = await storage.deleteMessageTemplate(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Message template not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting message template:", error);
      res.status(500).json({ error: "Failed to delete message template" });
    }
  });

  // Message routes
  app.get("/api/messages", async (req, res) => {
    try {
      const allMessages = await storage.getAllMessages();
      res.json(allMessages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.get("/api/messages/:id", async (req, res) => {
    try {
      const message = await storage.getMessageById(req.params.id);
      if (!message) {
        return res.status(404).json({ error: "Message not found" });
      }
      res.json(message);
    } catch (error) {
      console.error("Error fetching message:", error);
      res.status(500).json({ error: "Failed to fetch message" });
    }
  });

  app.post("/api/messages/send", async (req, res) => {
    try {
      const { subject, content, category, traderIds, scheduledFor } = req.body;
      
      const messageData = {
        subject,
        content,
        category: category || 'general',
        recipientCount: traderIds.length,
        status: scheduledFor ? 'scheduled' : 'sent',
        scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
        sentAt: scheduledFor ? new Date(scheduledFor) : new Date(),
      };
      
      const message = await storage.createMessage(messageData);
      
      for (const traderId of traderIds) {
        await storage.createTraderMessage({
          traderId,
          messageId: message.id,
          isRead: false,
          isAcknowledged: false,
        });
      }
      
      res.status(201).json(message);
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(400).json({ error: "Failed to send message" });
    }
  });

  // Trader inbox routes
  app.get("/api/trader-messages/:traderId", async (req, res) => {
    try {
      const messages = await storage.getTraderMessagesWithDetails(req.params.traderId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching trader messages:", error);
      res.status(500).json({ error: "Failed to fetch trader messages" });
    }
  });

  app.get("/api/trader-messages/:traderId/unread", async (req, res) => {
    try {
      const messages = await storage.getUnreadTraderMessages(req.params.traderId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching unread messages:", error);
      res.status(500).json({ error: "Failed to fetch unread messages" });
    }
  });

  app.get("/api/trader-messages/:traderId/alerts", async (req, res) => {
    try {
      const alerts = await storage.getUnacknowledgedAlerts(req.params.traderId);
      res.json(alerts);
    } catch (error) {
      console.error("Error fetching unacknowledged alerts:", error);
      res.status(500).json({ error: "Failed to fetch unacknowledged alerts" });
    }
  });

  app.get("/api/trader-messages/:traderId/count", async (req, res) => {
    try {
      const count = await storage.getUnreadCount(req.params.traderId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching unread count:", error);
      res.status(500).json({ error: "Failed to fetch unread count" });
    }
  });

  app.patch("/api/trader-messages/:id/read", async (req, res) => {
    try {
      const message = await storage.markAsRead(req.params.id);
      if (!message) {
        return res.status(404).json({ error: "Message not found" });
      }
      res.json(message);
    } catch (error) {
      console.error("Error marking message as read:", error);
      res.status(500).json({ error: "Failed to mark message as read" });
    }
  });

  app.patch("/api/trader-messages/:id/acknowledge", async (req, res) => {
    try {
      const message = await storage.markAsAcknowledged(req.params.id);
      if (!message) {
        return res.status(404).json({ error: "Message not found" });
      }
      res.json(message);
    } catch (error) {
      console.error("Error acknowledging message:", error);
      res.status(500).json({ error: "Failed to acknowledge message" });
    }
  });

  // Trader application routes
  app.get("/api/trader-applications", async (req, res) => {
    try {
      const { status } = req.query;
      let applications;
      if (status && typeof status === 'string') {
        applications = await storage.getTraderApplicationsByStatus(status);
      } else {
        applications = await storage.getAllTraderApplications();
      }
      res.json(applications);
    } catch (error) {
      console.error("Error fetching trader applications:", error);
      res.status(500).json({ error: "Failed to fetch trader applications" });
    }
  });

  app.get("/api/trader-applications/:id", async (req, res) => {
    try {
      const application = await storage.getTraderApplicationById(req.params.id);
      if (!application) {
        return res.status(404).json({ error: "Application not found" });
      }
      res.json(application);
    } catch (error) {
      console.error("Error fetching trader application:", error);
      res.status(500).json({ error: "Failed to fetch trader application" });
    }
  });

  app.post("/api/trader-applications", async (req, res) => {
    try {
      const validatedData = insertTraderApplicationSchema.parse(req.body);
      const application = await storage.createTraderApplication(validatedData);
      res.status(201).json(application);
    } catch (error) {
      console.error("Error creating trader application:", error);
      res.status(400).json({ error: "Invalid application data" });
    }
  });

  app.patch("/api/trader-applications/:id/status", async (req, res) => {
    try {
      const { status } = req.body;
      if (!status || !['pending', 'saved', 'approved', 'rejected'].includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
      }
      const application = await storage.updateTraderApplicationStatus(req.params.id, status);
      if (!application) {
        return res.status(404).json({ error: "Application not found" });
      }
      res.json(application);
    } catch (error) {
      console.error("Error updating application status:", error);
      res.status(500).json({ error: "Failed to update application status" });
    }
  });

  app.post("/api/trader-applications/:id/approve", async (req, res) => {
    try {
      const application = await storage.getTraderApplicationById(req.params.id);
      if (!application) {
        return res.status(404).json({ error: "Application not found" });
      }

      // Create a new trader from the application data
      const traderData = {
        businessName: application.companyName,
        contactName: application.contactName,
        email: application.email,
        phone: application.phone,
        category: application.proposedOffer.substring(0, 50),
        status: "active" as const,
        markets: application.selectedMarkets,
        notes: `Approved from application. Website: ${application.website}, Social: ${application.socialMedia}`,
      };

      const trader = await storage.createTrader(traderData);
      
      // Mark application as approved
      await storage.updateTraderApplicationStatus(req.params.id, 'approved');

      res.status(201).json({ trader, message: "Trader profile created successfully" });
    } catch (error) {
      console.error("Error approving application:", error);
      res.status(500).json({ error: "Failed to approve application" });
    }
  });

  app.delete("/api/trader-applications/:id", async (req, res) => {
    try {
      const success = await storage.deleteTraderApplication(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Application not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting trader application:", error);
      res.status(500).json({ error: "Failed to delete trader application" });
    }
  });

  return httpServer;
}
