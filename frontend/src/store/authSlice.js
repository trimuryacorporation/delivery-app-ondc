import { createSlice } from '@reduxjs/toolkit';
const auth = createSlice({ name: 'auth', initialState: { user: JSON.parse(localStorage.getItem('trimurya-user') || 'null'), token: localStorage.getItem('trimurya-token') }, reducers: { setSession(s, a) { s.user = a.payload.user; s.token = a.payload.token; localStorage.setItem('trimurya-token', s.token); localStorage.setItem('trimurya-user', JSON.stringify(s.user)); }, clearSession(s) { s.user = null; s.token = null; localStorage.removeItem('trimurya-token'); localStorage.removeItem('trimurya-user'); } } });
export const { setSession, clearSession } = auth.actions;
export default auth.reducer;
