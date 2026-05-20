const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const { nanoid } = require("nanoid");
const swaggerJsdoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");

const app = express();
const PORT = process.env.PORT || 3000;

const ACCESS_SECRET = process.env.ACCESS_SECRET || "access_secret_dev";
const REFRESH_SECRET = process.env.REFRESH_SECRET || "refresh_secret_dev";
const ACCESS_EXPIRES_IN = "15m";
const REFRESH_EXPIRES_IN = "7d";

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use((req, res, next) => {
  res.on("finish", () => {
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${res.statusCode} ${req.path}`
    );
  });
  next();
});

const ROLES = {
  USER: "user",
  SELLER: "seller",
  ADMIN: "admin",
};

const users = [];
const products = [];
const refreshTokens = new Set();

async function seed() {
  const seedUsers = [
    {
      email: "admin@example.com",
      first_name: "Главный",
      last_name: "Админ",
      password: "admin123",
      role: ROLES.ADMIN,
    },
    {
      email: "seller@example.com",
      first_name: "Продавец",
      last_name: "Тестовый",
      password: "seller123",
      role: ROLES.SELLER,
    },
    {
      email: "user@example.com",
      first_name: "Обычный",
      last_name: "Пользователь",
      password: "user123",
      role: ROLES.USER,
    },
  ];
  for (const u of seedUsers) {
    users.push({
      id: nanoid(8),
      email: u.email,
      first_name: u.first_name,
      last_name: u.last_name,
      password: await bcrypt.hash(u.password, 10),
      role: u.role,
      blocked: false,
    });
  }
  products.push(
    {
      id: nanoid(8),
      title: "Ноутбук",
      category: "Электроника",
      description: "Лёгкий ноутбук для учёбы",
      price: 75000,
    },
    {
      id: nanoid(8),
      title: "Книга по JavaScript",
      category: "Книги",
      description: "Современный учебник по JS",
      price: 1500,
    },
    {
      id: nanoid(8),
      title: "Чайник",
      category: "Бытовая техника",
      description: "Электрический чайник 1.7 л",
      price: 3200,
    }
  );
  console.log("Seed: 3 пользователя (admin/seller/user) и 3 товара");
}

function generateAccessToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    ACCESS_SECRET,
    { expiresIn: ACCESS_EXPIRES_IN }
  );
}

function generateRefreshToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    REFRESH_SECRET,
    { expiresIn: REFRESH_EXPIRES_IN }
  );
}

function publicUser(u) {
  return {
    id: u.id,
    email: u.email,
    first_name: u.first_name,
    last_name: u.last_name,
    role: u.role,
    blocked: u.blocked,
  };
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    return res
      .status(401)
      .json({ error: "Missing or invalid Authorization header" });
  }
  try {
    const payload = jwt.verify(token, ACCESS_SECRET);
    const user = users.find((u) => u.id === payload.sub);
    if (!user) return res.status(401).json({ error: "User not found" });
    if (user.blocked) return res.status(403).json({ error: "User is blocked" });
    req.user = { ...payload, role: user.role };
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

function roleMiddleware(allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    next();
  };
}

const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.0",
    info: {
      title: "KR2 API",
      version: "1.0.0",
      description:
        "API для контрольной работы №2: аутентификация (bcrypt+JWT), refresh-токены, RBAC, товары и пользователи",
    },
    servers: [{ url: `http://localhost:${PORT}` }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
    },
  },
  apis: [__filename],
});
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Регистрация пользователя
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password, first_name, last_name]
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *               first_name: { type: string }
 *               last_name: { type: string }
 *               role: { type: string, enum: [user, seller, admin] }
 *     responses:
 *       201: { description: Создан }
 *       400: { description: Некорректные данные }
 *       409: { description: Уже существует }
 */
app.post("/api/auth/register", async (req, res) => {
  const { email, password, first_name, last_name, role } = req.body || {};
  if (!email || !password || !first_name || !last_name) {
    return res
      .status(400)
      .json({ error: "email, password, first_name, last_name are required" });
  }
  if (users.some((u) => u.email === email)) {
    return res.status(409).json({ error: "email already exists" });
  }
  const allowed = [ROLES.USER, ROLES.SELLER, ROLES.ADMIN];
  const user = {
    id: nanoid(8),
    email,
    first_name,
    last_name,
    password: await bcrypt.hash(password, 10),
    role: allowed.includes(role) ? role : ROLES.USER,
    blocked: false,
  };
  users.push(user);
  res.status(201).json(publicUser(user));
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Вход в систему
 *     tags: [Auth]
 */
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }
  const user = users.find((u) => u.email === email);
  if (!user) return res.status(401).json({ error: "Invalid credentials" });
  if (user.blocked) return res.status(403).json({ error: "User is blocked" });
  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(401).json({ error: "Invalid credentials" });

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  refreshTokens.add(refreshToken);
  res.json({ accessToken, refreshToken });
});

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Обновление пары токенов
 *     tags: [Auth]
 */
app.post("/api/auth/refresh", (req, res) => {
  const { refreshToken } = req.body || {};
  if (!refreshToken)
    return res.status(400).json({ error: "refreshToken is required" });
  if (!refreshTokens.has(refreshToken))
    return res.status(401).json({ error: "Invalid refresh token" });
  try {
    const payload = jwt.verify(refreshToken, REFRESH_SECRET);
    const user = users.find((u) => u.id === payload.sub);
    if (!user) return res.status(401).json({ error: "User not found" });
    if (user.blocked)
      return res.status(403).json({ error: "User is blocked" });

    refreshTokens.delete(refreshToken);
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);
    refreshTokens.add(newRefreshToken);
    res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch {
    refreshTokens.delete(refreshToken);
    res.status(401).json({ error: "Invalid or expired refresh token" });
  }
});

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Получить информацию о текущем пользователе
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 */
app.get("/api/auth/me", authMiddleware, (req, res) => {
  const user = users.find((u) => u.id === req.user.sub);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(publicUser(user));
});

/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Список товаров
 *     tags: [Products]
 *     security: [{ bearerAuth: [] }]
 */
app.get(
  "/api/products",
  authMiddleware,
  roleMiddleware([ROLES.USER, ROLES.SELLER, ROLES.ADMIN]),
  (req, res) => {
    res.json(products);
  }
);

/**
 * @swagger
 * /api/products:
 *   post:
 *     summary: Создать товар (продавец / админ)
 *     tags: [Products]
 *     security: [{ bearerAuth: [] }]
 */
app.post(
  "/api/products",
  authMiddleware,
  roleMiddleware([ROLES.SELLER, ROLES.ADMIN]),
  (req, res) => {
    const { title, category, description, price } = req.body || {};
    if (!title || price === undefined) {
      return res.status(400).json({ error: "title and price are required" });
    }
    const product = {
      id: nanoid(8),
      title,
      category: category || "",
      description: description || "",
      price: Number(price),
    };
    products.push(product);
    res.status(201).json(product);
  }
);

/**
 * @swagger
 * /api/products/{id}:
 *   get:
 *     summary: Получить товар по id
 *     tags: [Products]
 *     security: [{ bearerAuth: [] }]
 */
app.get(
  "/api/products/:id",
  authMiddleware,
  roleMiddleware([ROLES.USER, ROLES.SELLER, ROLES.ADMIN]),
  (req, res) => {
    const product = products.find((p) => p.id === req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json(product);
  }
);

/**
 * @swagger
 * /api/products/{id}:
 *   put:
 *     summary: Обновить товар (продавец / админ)
 *     tags: [Products]
 *     security: [{ bearerAuth: [] }]
 */
app.put(
  "/api/products/:id",
  authMiddleware,
  roleMiddleware([ROLES.SELLER, ROLES.ADMIN]),
  (req, res) => {
    const product = products.find((p) => p.id === req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    const { title, category, description, price } = req.body || {};
    if (title !== undefined) product.title = title;
    if (category !== undefined) product.category = category;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = Number(price);
    res.json(product);
  }
);

/**
 * @swagger
 * /api/products/{id}:
 *   delete:
 *     summary: Удалить товар (только админ)
 *     tags: [Products]
 *     security: [{ bearerAuth: [] }]
 */
app.delete(
  "/api/products/:id",
  authMiddleware,
  roleMiddleware([ROLES.ADMIN]),
  (req, res) => {
    const idx = products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: "Product not found" });
    const removed = products.splice(idx, 1)[0];
    res.json(removed);
  }
);

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Список пользователей (только админ)
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 */
app.get(
  "/api/users",
  authMiddleware,
  roleMiddleware([ROLES.ADMIN]),
  (req, res) => {
    res.json(users.map(publicUser));
  }
);

/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     summary: Пользователь по id (только админ)
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 */
app.get(
  "/api/users/:id",
  authMiddleware,
  roleMiddleware([ROLES.ADMIN]),
  (req, res) => {
    const user = users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(publicUser(user));
  }
);

/**
 * @swagger
 * /api/users/{id}:
 *   put:
 *     summary: Обновить пользователя (только админ)
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 */
app.put(
  "/api/users/:id",
  authMiddleware,
  roleMiddleware([ROLES.ADMIN]),
  async (req, res) => {
    const user = users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    const { email, first_name, last_name, role, password } = req.body || {};
    if (email !== undefined) {
      if (users.some((u) => u.email === email && u.id !== user.id)) {
        return res.status(409).json({ error: "email already exists" });
      }
      user.email = email;
    }
    if (first_name !== undefined) user.first_name = first_name;
    if (last_name !== undefined) user.last_name = last_name;
    if (role !== undefined && Object.values(ROLES).includes(role)) {
      user.role = role;
    }
    if (password) {
      user.password = await bcrypt.hash(password, 10);
    }
    res.json(publicUser(user));
  }
);

/**
 * @swagger
 * /api/users/{id}:
 *   delete:
 *     summary: Заблокировать пользователя (только админ)
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 */
app.delete(
  "/api/users/:id",
  authMiddleware,
  roleMiddleware([ROLES.ADMIN]),
  (req, res) => {
    const user = users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    if (user.id === req.user.sub) {
      return res.status(400).json({ error: "Нельзя заблокировать самого себя" });
    }
    user.blocked = true;
    res.json(publicUser(user));
  }
);

seed().then(() => {
  app.listen(PORT, () => {
    console.log(`Сервер: http://localhost:${PORT}`);
    console.log(`Swagger: http://localhost:${PORT}/api-docs`);
  });
});
