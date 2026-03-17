const app = express();

// ✅ ADD THIS LINE — required to read real client IP behind proxies/Render
app.set("trust proxy", true);

// rest stays the same...
app.use(cors({ origin: true, credentials: true }));