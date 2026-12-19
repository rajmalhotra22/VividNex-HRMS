require("dotenv").config({ quiet: true })

const mongoose = require("mongoose")
const User = require("../models/User")
const connectDB = require("../config/database")

const createAdmin = async () => {
  try {
    await connectDB()

    await User.init()
    const existingAdmin = await User.findOne({
      role: "Admin"
    })

    if (existingAdmin) {
      console.log("Admin already exists")
      return
    }

    if (!process.env.ADMIN_PASSWORD || !process.env.ADMIN_EMAIL) {
      throw new Error("Admin details missing")
    }

    await User.create({
      employeeId: "VN001",
      name: process.env.ADMIN_NAME?.trim() || "Raj Malhotra",
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
      role: "Admin"
    })

    console.log("Admin created successfully")

  } catch (error) {
    console.error("Admin creation failed:", error.name)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}

createAdmin()