const router = require("express").Router();
const User = require("../../model/User");
const { registerValidation, loginValidation } = require("../../validation");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const verifyTokenMiddleware = require("./verifyTokenMiddleware");
const isAdminMiddleware = require("./isAdminMiddleware");
router.get("/", (req, res) => {
  res.json({ message: "auth index" });
});
router.post("/register", async (req, res, next) => {
  try {
    const validation = registerValidation(req.body);
    if ("error" in validation) {
      throw new Error(validation.error.details[0].message);
    }

    // Check if email exists in db
    console.log("User DB readyState:", User.db.readyState);
    const mongoose = require("mongoose");

    console.log({
      userState: User.db.readyState,
      defaultState: mongoose.connection.readyState,
      sameConnection: User.db === mongoose.connection,
    });
    const emailExist = await User.findOne({
      email: req.body.email,
    });

    if (emailExist) {
      throw new Error("Email already exists");
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(req.body.password, salt);

    const user = new User({
      name: req.body.name,
      email: req.body.email,
      password: hashedPassword,
    });
    let savedUser = await user.save();

    // create and assaign a jwt
    //console.log(process.env.ACCESS_TOKEN_SECRET);

    //! JWT EXPIRES IN 3 HOUR OF CREATION
    const token = jwt.sign(
      {
        _id: savedUser._id,
      },
      process.env.ACCESS_TOKEN_SECRET,
      {
        expiresIn: "3h",
      },
    );
    res.header("auth-token", token).send({
      token: token,
      logged_in: true,
      uid: savedUser._id,
    });
  } catch (error) {
    next(error);
  }
});

// LOGIN

router.post("/login", async (req, res, next) => {
  try {
    const validation = loginValidation(req.body);
    if ("error" in validation) {
      throw new Error(validation.error.details[0].message);
    }

    // Check if email exists in db
    const user = await User.findOne({
      email: req.body.email,
    });

    if (!user) {
      throw new Error("User doesn't exist");
    }

    // check password status

    const valid_pass = await bcrypt.compare(req.body.password, user.password);

    if (!valid_pass) {
      throw new Error("Invalid password");
    }

    // create and assaign a jwt

    //! JWT EXPIRES IN 3 HOUR OF CREATION
    const token = jwt.sign(
      {
        _id: user._id,
      },
      process.env.ACCESS_TOKEN_SECRET,
      {
        expiresIn: "3h",
      },
    );
    res.header("auth-token", token).json({
      token: token,
      logged_in: true,
      uid: user._id,
      is_admin: user.isAdmin,
      isApproved: user.isApproved,
    });
  } catch (error) {
    next(error);
  }
});

router.get("/verify/:id", async (req, res, next) => {
  try {
    let token = req.params.id;
    // console.log(process.env.ACCESS_TOKEN_SECRET);
    const verified = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    console.log(verified);
    const uid = verified._id;

    const user = await User.findById(uid);
    if (!user) {
      throw new Error("User with that token doesn't exist");
    }
    res.json({
      valid: true,
      isAdmin: user.isAdmin,
      uid: uid,
      isApproved: user.isApproved,
    });
  } catch (error) {
    next(error);
  }
});
router.post(
  "/approve_user",
  verifyTokenMiddleware,
  isAdminMiddleware,
  async (req, res, next) => {
    try {
      let uid = req.body.uid;

      const success = await User.findByIdAndUpdate(
        uid,
        { isApproved: true },
        { upsert: false },
      );

      res.json({
        success: true,
      });
    } catch (error) {
      next(error);
    }
  },
);

module.exports = {
  router: router,
};
