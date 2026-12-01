import React from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './routes/routes.jsx';
import ToastContainer from './components/shared/ToastContainer.jsx';

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <ToastContainer />
    </>
  );
}
