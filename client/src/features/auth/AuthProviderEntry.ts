/**
 * Cửa nhập riêng cho layout gốc (server component). Import AuthProvider qua `./public`
 * khiến Next duyệt cả file gom export và đưa mọi component client trong đó (form đăng ký,
 * ô tìm trường…) vào bundle của mọi trang. Ở đây chỉ có đúng một ranh giới 'use client'.
 */
export { AuthProvider } from './ui/AuthProvider'
