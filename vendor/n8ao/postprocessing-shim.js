// N8AO 同时支持 three 与 postprocessing 两套管线; 本项目只用前者, 这里提供空基类。
export class Pass { constructor() { this.enabled = true; } }
