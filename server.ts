import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import helmet from "helmet";
import { fileURLToPath } from "url";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { 
  CallToolRequestSchema, 
  ListToolsRequestSchema,
  ErrorCode,
  McpError
} from "@modelcontextprotocol/sdk/types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- MCP Server Setup ---
const mcpServer = new Server(
  {
    name: "schema-bridge-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Define tools
mcpServer.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "generate_schema",
      description: "Generates JSON-LD schema markup for a given type and data.",
      inputSchema: {
        type: "object",
        properties: {
          type: { type: "string", description: "The schema.org type (e.g., Article, Product)" },
          data: { type: "object", description: "The data to include in the schema" },
        },
        required: ["type", "data"],
      },
    },
    {
      name: "fetch_wp_metadata",
      description: "Fetches metadata from a WordPress URL to help generate schema.",
      inputSchema: {
        type: "object",
        properties: {
          url: { type: "string", description: "The URL of the WordPress post/page" },
        },
        required: ["url"],
      },
    },
  ],
}));

mcpServer.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === "generate_schema") {
    const { type, data } = args as any;
    const schema = {
      "@context": "https://schema.org",
      "@type": type,
      ...data,
    };
    return {
      content: [{ type: "text", text: JSON.stringify(schema, null, 2) }],
    };
  }

  if (name === "fetch_wp_metadata") {
    const { url } = args as any;
    // Simulated fetch
    const metadata = {
      title: "Sample WordPress Post",
      description: "Extracted from " + url,
      author: "AI Bridge",
      datePublished: new Date().toISOString(),
      url: url
    };
    return {
      content: [{ type: "text", text: JSON.stringify(metadata, null, 2) }],
    };
  }

  throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
});

// --- Transport Selection ---
const isStdio = process.argv.includes("--stdio");

async function startServer() {
  if (isStdio) {
    const transport = new StdioServerTransport();
    await mcpServer.connect(transport);
    console.error("MCP Server running on stdio");
    return;
  }

  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(cors());
  app.use(helmet({
    contentSecurityPolicy: false,
  }));

  // --- MCP SSE Endpoints ---
  let transport: SSEServerTransport | null = null;

  app.get("/sse", async (req, res) => {
    transport = new SSEServerTransport("/messages", res);
    await mcpServer.connect(transport);
  });

  app.post("/messages", async (req, res) => {
    if (transport) {
      await transport.handlePostMessage(req, res);
    } else {
      res.status(400).send("No active SSE transport");
    }
  });

  // --- Schema Generation API (for Frontend) ---

  app.post("/api/schema/generate", (req, res) => {
    const { type, data } = req.body;
    
    if (!type || !data) {
      return res.status(400).json({ error: "Missing type or data" });
    }

    try {
      let schema: any = {
        "@context": "https://schema.org",
        "@type": type,
      };

      // Basic mapping logic (simplified for now)
      Object.assign(schema, data);

      res.json({ schema });
    } catch (error) {
      res.status(500).json({ error: "Failed to generate schema" });
    }
  });

  // --- WordPress Bridge (Simulated) ---
  app.get("/api/wp/fetch-metadata", async (req, res) => {
    const { url } = req.query;
    if (!url) return res.status(400).json({ error: "URL required" });

    // In a real scenario, we'd fetch from WP REST API
    // For now, we simulate metadata extraction
    res.json({
      title: "Sample WordPress Post",
      description: "This is a sample description from a WordPress post.",
      author: "Admin",
      datePublished: new Date().toISOString(),
      image: "https://picsum.photos/seed/wp/800/600",
      url: url
    });
  });

  // --- Vite Middleware ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
