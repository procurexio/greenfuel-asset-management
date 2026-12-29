import mysql from "mysql2/promise";

const pool = mysql.createPool({
  queueLimit: 100,
  connectTimeout: 10000,
  host: process.env.MYSQL_HOST,
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
  // Calendar dates have no timezone. Returning them as strings stops them shifting by a day.
  dateStrings: ["DATE"],
});

export default pool;
