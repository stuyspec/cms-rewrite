const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
const morgan = require("morgan");
const dotenv = require("dotenv").config();
const middlewares = require("./middlewares");
const fileUpload = require("express-fileupload");
const app = express();
// Middleware

let env = process.env.NODE_ENV || "development";
if (env == "development") {
  app.use(cors());
}

console.log(`App is in ${env}!`);

app.use(express.json());
app.use(
  fileUpload({
    createParentPath: true,
  }),
);
app.use(helmet());
app.use(morgan("tiny"));

const db_str = process.env.MONGODB_URI;

const db = mongoose.connection;
db.on("disconnected", () => console.error("MongoDB disconnected"));
db.on("reconnected", () => console.log("MongoDB reconnected"));
db.on("error", (err) => console.error("MongoDB connection error:", err));

mongoose.connect(
  db_str,
  {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  },
  (error) => {
    if (error) {
      console.error(error);
    } else {
      console.log("connected to db!");
    }
  },
);

// import Routes
const apiRouter = require("./routes/api").router;

//Routes Middleware
app.use("/api/", apiRouter);
app.get("/", function (req, res) {
  res.send("Hello World to the backend");
});

// Configure a middleware for 404s and the error handler
app.use(middlewares.notFound);
app.use(middlewares.errorHandler);

const port = process.env.PORT || 5678;
app.listen(port, () => {
  console.log("Server is up and running at http://127.0.0.1:" + port);
});
