# HyperDual

*HyperDual* is an interactive geometry software build on WebGL. It supports exploring constructions and tessellations in the hyperbolic plane. This project was part of my bachelor thesis *BSc-Hyperbolische-Parkettierungen*.

## Installation

HyperDual can be hosted locally by running the following [NPM](https://www.npmjs.com/) command.

```sh
npm run serve
```

Alternatively HyperDual can be hosted by a static web server, by serving the `public` directory.

## Credit

### Libraries

* Greggman. [TWGL, A Tiny WebGL helper Library](https://twgljs.org/)
* Luiz Américo. [TinyBind](https://blikblum.github.io/tinybind/docs/reference/)
* Bootstrap. [Bootstrap 5.3](https://getbootstrap.com/)

### Inspiration

The shader source code for Wythoff-Tessellation is based on the following implementations from [Shadertoy](https://www.shadertoy.com):

* Fizzer. [Wythoff Uniform Tilings + Duals](https://www.shadertoy.com/view/3tyXWw)
* Mattz. [Hyperbolic Wythoff Explorer](https://www.shadertoy.com/view/wtj3Ry)
