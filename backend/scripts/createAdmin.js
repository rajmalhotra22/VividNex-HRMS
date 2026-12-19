require("dotenv").config()

const mongoose = require("mongoose")
const User = require("../models/User")
const connectDB = require("../config/database")

const createAdmin = async () => {
  try {
    await connectDB()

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

    const admin = await User.create({
      employeeId: "VN001",
      name: "Raj Malhotra",
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
      role: "Admin"
    })

    console.log("Admin Created Successfully ✅")
    console.log("Employee ID:", admin.employeeId)
    console.log("Role:", admin.role)

  } catch (error) {
    console.error("Admin creation failed:", error.name)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}

createAdmin()