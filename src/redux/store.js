import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./auth/authSlice";
import userReducer from "./user/userSlice";
import eventReducer from "./event/eventSlice";
import qrReducer from "./qr/qrSlice";
import adminReducer from "./admin/adminSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    user: userReducer,
    event: eventReducer,
    qr: qrReducer,
    admin: adminReducer,
  },
});
