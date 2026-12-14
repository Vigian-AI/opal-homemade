import app from "./src/app.js";
import { env } from "./src/config/env.js";

app.listen(env.PORT, () => {
  console.log(`Homemade Opal API berjalan di http://localhost:${env.PORT}`);
  console.log(`Database: Supabase (${env.SUPABASE_URL})`);
  console.log(`Environment: ${env.NODE_ENV}`);
});
