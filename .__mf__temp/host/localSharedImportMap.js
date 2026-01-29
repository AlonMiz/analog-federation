
// Windows temporarily needs this file, https://github.com/module-federation/vite/issues/68

    import {loadShare} from "@module-federation/runtime";
    const importMap = {
      
        "@angular/common": async () => {
          let pkg = await import("__mf__virtual/host__prebuild___mf_0_angular_mf_1_common__prebuild__.js");
            return pkg;
        }
      ,
        "@angular/core": async () => {
          let pkg = await import("__mf__virtual/host__prebuild___mf_0_angular_mf_1_core__prebuild__.js");
            return pkg;
        }
      ,
        "@angular/platform-browser": async () => {
          let pkg = await import("__mf__virtual/host__prebuild___mf_0_angular_mf_1_platform_mf_2_browser__prebuild__.js");
            return pkg;
        }
      ,
        "@angular/router": async () => {
          let pkg = await import("__mf__virtual/host__prebuild___mf_0_angular_mf_1_router__prebuild__.js");
            return pkg;
        }
      ,
        "react": async () => {
          let pkg = await import("__mf__virtual/host__prebuild__react__prebuild__.js");
            return pkg;
        }
      ,
        "react-dom": async () => {
          let pkg = await import("__mf__virtual/host__prebuild__react_mf_2_dom__prebuild__.js");
            return pkg;
        }
      ,
        "rxjs": async () => {
          let pkg = await import("__mf__virtual/host__prebuild__rxjs__prebuild__.js");
            return pkg;
        }
      ,
        "zone.js": async () => {
          let pkg = await import("__mf__virtual/host__prebuild__zone_mf_3_js__prebuild__.js");
            return pkg;
        }
      
    }
      const usedShared = {
      
          "@angular/common": {
            name: "@angular/common",
            version: "21.0.8",
            scope: ["default"],
            loaded: false,
            from: "host",
            async get () {
              if (false) {
                throw new Error(`Shared module '${"@angular/common"}' must be provided by host`);
              }
              usedShared["@angular/common"].loaded = true
              const {"@angular/common": pkgDynamicImport} = importMap
              const res = await pkgDynamicImport()
              const exportModule = {...res}
              // All npm packages pre-built by vite will be converted to esm
              Object.defineProperty(exportModule, "__esModule", {
                value: true,
                enumerable: false
              })
              return function () {
                return exportModule
              }
            },
            shareConfig: {
              singleton: true,
              requiredVersion: "^21.0.0",
              
            }
          }
        ,
          "@angular/core": {
            name: "@angular/core",
            version: "21.0.8",
            scope: ["default"],
            loaded: false,
            from: "host",
            async get () {
              if (false) {
                throw new Error(`Shared module '${"@angular/core"}' must be provided by host`);
              }
              usedShared["@angular/core"].loaded = true
              const {"@angular/core": pkgDynamicImport} = importMap
              const res = await pkgDynamicImport()
              const exportModule = {...res}
              // All npm packages pre-built by vite will be converted to esm
              Object.defineProperty(exportModule, "__esModule", {
                value: true,
                enumerable: false
              })
              return function () {
                return exportModule
              }
            },
            shareConfig: {
              singleton: true,
              requiredVersion: "^21.0.0",
              
            }
          }
        ,
          "@angular/platform-browser": {
            name: "@angular/platform-browser",
            version: "21.0.8",
            scope: ["default"],
            loaded: false,
            from: "host",
            async get () {
              if (false) {
                throw new Error(`Shared module '${"@angular/platform-browser"}' must be provided by host`);
              }
              usedShared["@angular/platform-browser"].loaded = true
              const {"@angular/platform-browser": pkgDynamicImport} = importMap
              const res = await pkgDynamicImport()
              const exportModule = {...res}
              // All npm packages pre-built by vite will be converted to esm
              Object.defineProperty(exportModule, "__esModule", {
                value: true,
                enumerable: false
              })
              return function () {
                return exportModule
              }
            },
            shareConfig: {
              singleton: true,
              requiredVersion: "^21.0.0",
              
            }
          }
        ,
          "@angular/router": {
            name: "@angular/router",
            version: "21.0.8",
            scope: ["default"],
            loaded: false,
            from: "host",
            async get () {
              if (false) {
                throw new Error(`Shared module '${"@angular/router"}' must be provided by host`);
              }
              usedShared["@angular/router"].loaded = true
              const {"@angular/router": pkgDynamicImport} = importMap
              const res = await pkgDynamicImport()
              const exportModule = {...res}
              // All npm packages pre-built by vite will be converted to esm
              Object.defineProperty(exportModule, "__esModule", {
                value: true,
                enumerable: false
              })
              return function () {
                return exportModule
              }
            },
            shareConfig: {
              singleton: true,
              requiredVersion: "^21.0.0",
              
            }
          }
        ,
          "react": {
            name: "react",
            version: "19.2.3",
            scope: ["default"],
            loaded: false,
            from: "host",
            async get () {
              if (false) {
                throw new Error(`Shared module '${"react"}' must be provided by host`);
              }
              usedShared["react"].loaded = true
              const {"react": pkgDynamicImport} = importMap
              const res = await pkgDynamicImport()
              const exportModule = {...res}
              // All npm packages pre-built by vite will be converted to esm
              Object.defineProperty(exportModule, "__esModule", {
                value: true,
                enumerable: false
              })
              return function () {
                return exportModule
              }
            },
            shareConfig: {
              singleton: true,
              requiredVersion: "^19.0.0",
              
            }
          }
        ,
          "react-dom": {
            name: "react-dom",
            version: "19.2.3",
            scope: ["default"],
            loaded: false,
            from: "host",
            async get () {
              if (false) {
                throw new Error(`Shared module '${"react-dom"}' must be provided by host`);
              }
              usedShared["react-dom"].loaded = true
              const {"react-dom": pkgDynamicImport} = importMap
              const res = await pkgDynamicImport()
              const exportModule = {...res}
              // All npm packages pre-built by vite will be converted to esm
              Object.defineProperty(exportModule, "__esModule", {
                value: true,
                enumerable: false
              })
              return function () {
                return exportModule
              }
            },
            shareConfig: {
              singleton: true,
              requiredVersion: "^19.0.0",
              
            }
          }
        ,
          "rxjs": {
            name: "rxjs",
            version: "7.8.2",
            scope: ["default"],
            loaded: false,
            from: "host",
            async get () {
              if (false) {
                throw new Error(`Shared module '${"rxjs"}' must be provided by host`);
              }
              usedShared["rxjs"].loaded = true
              const {"rxjs": pkgDynamicImport} = importMap
              const res = await pkgDynamicImport()
              const exportModule = {...res}
              // All npm packages pre-built by vite will be converted to esm
              Object.defineProperty(exportModule, "__esModule", {
                value: true,
                enumerable: false
              })
              return function () {
                return exportModule
              }
            },
            shareConfig: {
              singleton: true,
              requiredVersion: "^7.8.0",
              
            }
          }
        ,
          "zone.js": {
            name: "zone.js",
            version: "0.16.0",
            scope: ["default"],
            loaded: false,
            from: "host",
            async get () {
              if (false) {
                throw new Error(`Shared module '${"zone.js"}' must be provided by host`);
              }
              usedShared["zone.js"].loaded = true
              const {"zone.js": pkgDynamicImport} = importMap
              const res = await pkgDynamicImport()
              const exportModule = {...res}
              // All npm packages pre-built by vite will be converted to esm
              Object.defineProperty(exportModule, "__esModule", {
                value: true,
                enumerable: false
              })
              return function () {
                return exportModule
              }
            },
            shareConfig: {
              singleton: true,
              requiredVersion: "^0.15.0",
              
            }
          }
        
    }
      const usedRemotes = [
      ]
      export {
        usedShared,
        usedRemotes
      }
      