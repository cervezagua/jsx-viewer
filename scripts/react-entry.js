// Entry point bundled into vendor/react.bundle.js.
// React 19 no longer ships UMD builds, so we expose the globals ourselves.
import * as React from 'react';
import * as ReactDOM from 'react-dom';
import * as ReactDOMClient from 'react-dom/client';

window.React = React;
window.ReactDOM = Object.assign({}, ReactDOM, ReactDOMClient);
