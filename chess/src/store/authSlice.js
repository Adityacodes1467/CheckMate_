import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { clearCurrentUser, getCurrentUser, registerUser, signIn } from "../utils/localAuth";

export const signInUser = createAsyncThunk("auth/signIn", async ({ email, password }, { rejectWithValue }) => {
    try {
        return await signIn(email, password);
    } catch (error) {
        return rejectWithValue(error.message);
    }
});

export const registerNewUser = createAsyncThunk("auth/register", async ({ email, password }, { rejectWithValue }) => {
    try {
        return await registerUser(email, password);
    } catch (error) {
        return rejectWithValue(error.message);
    }
});

const authSlice = createSlice({
    name: "auth",
    initialState: { user: getCurrentUser(), status: "idle", error: null },
    reducers: {
        signedOut(state) {
            state.user = null;
            state.status = "idle";
            state.error = null;
        },
    },
    extraReducers(builder) {
        [signInUser, registerNewUser].forEach((thunk) => {
            builder
                .addCase(thunk.pending, (state) => { state.status = "loading"; state.error = null; })
                .addCase(thunk.fulfilled, (state, action) => { state.status = "succeeded"; state.user = action.payload; })
                .addCase(thunk.rejected, (state, action) => { state.status = "failed"; state.error = action.payload || "Sign in failed."; });
        });
    },
});

export const signOutUser = () => (dispatch) => {
    clearCurrentUser();
    dispatch(authSlice.actions.signedOut());
};

export default authSlice.reducer;
