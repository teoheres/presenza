import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import pushRouter from './routes/push.js';
import meRouter from './routes/me.js';


const app = express();


app.use(cors());
app.use(express.json());

// Routes are versioned under /v1 so you can evolve the API later.
app.use('/v1/health', healthRouter);
app.use('/v1/auth', authRouter);
app.use('/v1/push', pushRouter);
app.use('/v1/me', meRouter);

app.get('/', (req, res) => {
  res.json({ service: 'presenza-api', status: 'ok' });
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`Presenza API listening on http://localhost:${port}`);
});
