globalThis.designs = [
  {
    "name": "Mach–Zehnder interferometer",
    "zh": "马赫–曾德尔干涉仪",
    "family": "mzi",
    "desc": "两臂经分束与合束形成相位干涉。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/mzis/mzi.py",
    "file": "sources/mzi.py",
    "stages": 1,
    "sourceFunction": "mzi",
    "sourceDefaults": {
      "delta_length": 10.0,
      "length_y": 2.0,
      "length_x": 0.1,
      "nbends": 2,
      "min_length": 0.01
    }
  },
  {
    "name": "MZI lattice",
    "zh": "级联干涉滤波器",
    "family": "mesh",
    "desc": "级联耦合级与差分延迟臂产生波长选择性。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/mzis/mzi_lattice.py",
    "file": "sources/mzi_lattice.py",
    "stages": 3,
    "sourceFunction": "mzi_lattice",
    "sourceDefaults": {
      "coupler_lengths": [
        10.0,
        20.0
      ],
      "coupler_gaps": [
        0.2,
        0.3
      ],
      "delta_lengths": [
        10.0
      ]
    }
  },
  {
    "name": "Cascaded ring array",
    "zh": "级联微环阵列",
    "family": "ring",
    "desc": "多个单总线环沿同一条波导级联。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/rings/ring_single_array.py",
    "file": "sources/ring_single_array.py",
    "stages": 3,
    "sourceFunction": "ring_single_array",
    "sourceDefaults": {
      "spacing": 15.0
    }
  },
  {
    "name": "All-pass ring",
    "zh": "单总线微环",
    "family": "ring",
    "desc": "总线通过近场耦合激发闭合环路。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/rings/ring_single.py",
    "file": "sources/ring_single.py",
    "stages": 1,
    "sourceFunction": "ring_single",
    "sourceDefaults": {
      "gap": 0.2,
      "length_x": 4.0,
      "length_y": 0.6
    }
  },
  {
    "name": "Add-drop ring",
    "zh": "双总线微环",
    "family": "ring",
    "desc": "上下两条总线经微环交换谐振波长的能量。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/rings/ring_double.py",
    "file": "sources/ring_double.py",
    "stages": 1,
    "sourceFunction": "ring_double",
    "sourceDefaults": {
      "gap": 0.2,
      "length_x": 0.01,
      "length_y": 0.01
    }
  },
  {
    "name": "Heated ring",
    "zh": "热调谐微环",
    "family": "ring",
    "desc": "加热器改变光程，可平移谐振峰。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/rings/ring_heater.py",
    "file": "sources/ring_heater.py",
    "stages": 1,
    "sourceFunction": "ring_double_heater",
    "sourceDefaults": {
      "gap": 0.2,
      "length_x": 1.0,
      "length_y": 0.01,
      "via_stack_offset": [
        1,
        0
      ]
    }
  },
  {
    "name": "PN ring modulator",
    "zh": "PN 结微环调制器",
    "family": "ring",
    "desc": "载流子调控改变环的相位与损耗。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/rings/ring_pn.py",
    "file": "sources/ring_pn.py",
    "stages": 1,
    "sourceFunction": "ring_single_pn",
    "sourceDefaults": {
      "gap": 0.3,
      "radius": 5.0,
      "doping_angle": 250,
      "doped_heater_angle_buffer": 10,
      "doped_heater_width": 0.5,
      "doped_heater_waveguide_offset": 1.175,
      "pn_vias_width": 3,
      "slab_simplify": 0.05
    }
  },
  {
    "name": "Coupled-resonator waveguide",
    "zh": "耦合谐振器链",
    "family": "ring",
    "desc": "相邻谐振器依次耦合形成多极点响应。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/rings/ring_crow.py",
    "file": "sources/ring_crow.py",
    "stages": 3,
    "sourceFunction": "ring_crow",
    "sourceDefaults": {
      "gaps": [
        0.2,
        0.2,
        0.2,
        0.2
      ],
      "radius": [
        10.0,
        10.0,
        10.0
      ],
      "ring_cross_sections": [
        "strip",
        "strip",
        "strip"
      ],
      "length_x": 0,
      "lengths_y": [
        0,
        0,
        0
      ]
    }
  },
  {
    "name": "Microdisk resonator",
    "zh": "微盘谐振器",
    "family": "ring",
    "desc": "弯曲波导激发微盘中的回音壁模式。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/rings/disk.py",
    "file": "sources/disk.py",
    "stages": 1,
    "sourceFunction": "disk",
    "sourceDefaults": {
      "radius": 10.0,
      "gap": 0.2,
      "wrap_angle_deg": 180.0,
      "parity": 1
    }
  },
  {
    "name": "MZIT interferometer",
    "zh": "紧凑折叠干涉仪",
    "family": "mzi",
    "desc": "折叠路径连接两个耦合区，以臂间光程差产生干涉。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/mzis/mzit.py",
    "file": "sources/mzit.py",
    "stages": 1,
    "sourceFunction": "mzit",
    "sourceDefaults": {
      "w0": 0.5,
      "w1": 0.45,
      "w2": 0.55,
      "dy": 2.0,
      "delta_length": 10.0,
      "length": 1.0,
      "coupler_length1": 5.0,
      "coupler_length2": 10.0,
      "coupler_gap1": 0.2,
      "coupler_gap2": 0.3,
      "taper_length": 5.0
    }
  },
  {
    "name": "Electrically addressed MZI",
    "zh": "带电极焊盘的干涉仪",
    "family": "mzi",
    "desc": "光学干涉臂连接电驱动端口。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/mzis/mzi_pads_center.py",
    "file": "sources/mzi_pads_center.py",
    "stages": 1,
    "sourceFunction": "mzi_pads_center",
    "sourceDefaults": {
      "length_x": 500,
      "length_y": 40,
      "delta_length": 40.0
    }
  },
  {
    "name": "Directional coupler",
    "zh": "定向耦合器",
    "family": "coupler",
    "desc": "并行波导间的倏逝场交换光功率。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/couplers/coupler.py",
    "file": "sources/coupler.py",
    "stages": 1,
    "sourceFunction": "coupler",
    "sourceDefaults": {
      "gap": 0.236,
      "length": 20.0,
      "dy": 4.0,
      "dx": 10.0
    }
  },
  {
    "name": "Adiabatic coupler",
    "zh": "绝热耦合器",
    "family": "coupler",
    "desc": "耦合区的波导渐变以实现模式演化。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/couplers/coupler_adiabatic.py",
    "file": "sources/coupler_adiabatic.py",
    "stages": 1,
    "sourceFunction": "coupler_adiabatic",
    "sourceDefaults": {
      "length1": 20.0,
      "length2": 50.0,
      "length3": 30.0,
      "wg_sep": 1.0,
      "input_wg_sep": 3.0,
      "output_wg_sep": 3.0,
      "dw": 0.1
    }
  },
  {
    "name": "Asymmetric coupler",
    "zh": "非对称耦合器",
    "family": "coupler",
    "desc": "不对称波导结构调节耦合段的功率交换。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/couplers/coupler_asymmetric.py",
    "file": "sources/coupler_asymmetric.py",
    "stages": 1,
    "sourceFunction": "coupler_asymmetric",
    "sourceDefaults": {
      "gap": 0.234,
      "dy": 2.5,
      "dx": 10.0
    }
  },
  {
    "name": "1 × 2 MMI",
    "zh": "多模干涉分束器",
    "family": "coupler",
    "desc": "利用多模区的自成像实现一分二。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/mmis/mmi1x2.py",
    "file": "sources/mmi1x2.py",
    "stages": 1,
    "sourceFunction": "mmi1x2",
    "sourceDefaults": {
      "width_taper": 1.0,
      "length_taper": 10.0,
      "length_mmi": 5.5,
      "width_mmi": 2.5,
      "gap_mmi": 0.25
    }
  },
  {
    "name": "2 × 2 MMI",
    "zh": "双输入多模干涉器",
    "family": "coupler",
    "desc": "两个输入与两个输出通过多模区进行相干耦合。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/mmis/mmi2x2.py",
    "file": "sources/mmi2x2.py",
    "stages": 1,
    "sourceFunction": "mmi2x2",
    "sourceDefaults": {
      "width_taper": 1.0,
      "length_taper": 10.0,
      "length_mmi": 5.5,
      "width_mmi": 2.5,
      "gap_mmi": 0.25
    }
  },
  {
    "name": "Serpentine delay",
    "zh": "蛇形延迟线",
    "family": "delay",
    "desc": "折返波导在有限面积内增加传播长度。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/spirals/delay_snake.py",
    "file": "sources/delay_snake.py",
    "stages": 1,
    "sourceFunction": "delay_snake",
    "sourceDefaults": {
      "length": 1600.0,
      "length0": 0.0,
      "length2": 0.0,
      "n": 2
    }
  },
  {
    "name": "Double spiral",
    "zh": "双螺旋延迟线",
    "family": "delay",
    "desc": "双螺旋波导在紧凑占地内积累光程。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/spirals/spiral_double.py",
    "file": "sources/spiral_double.py",
    "stages": 1,
    "sourceFunction": "spiral_double",
    "sourceDefaults": {
      "min_bend_radius": 10.0,
      "separation": 2.0,
      "number_of_loops": 3,
      "npoints": 1000
    }
  },
  {
    "name": "Bent-coupled ring",
    "zh": "弯曲耦合微环",
    "family": "ring",
    "desc": "环与总线沿弧段共向传播以延长耦合区。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/rings/ring_single_bend_coupler.py",
    "file": "sources/ring_single_bend_coupler.py",
    "stages": 1,
    "sourceFunction": "ring_single_bend_coupler",
    "sourceDefaults": {
      "radius": 5.0,
      "gap": 0.2,
      "coupling_angle_coverage": 180.0,
      "length_x": 0.6,
      "length_y": 0.6
    }
  },
  {
    "name": "Bent add-drop ring",
    "zh": "弯耦合双总线微环",
    "family": "ring",
    "desc": "两个弯曲耦合区将环连接至上下总线。",
    "source": "https://github.com/gdsfactory/gdsfactory/blob/7407836dd5d872c704fc06f38562a2ffc88049dc/gdsfactory/component_functions/rings/ring_double_bend_coupler.py",
    "file": "sources/ring_double_bend_coupler.py",
    "stages": 1,
    "sourceFunction": "ring_double_bend_coupler",
    "sourceDefaults": {
      "radius": 5.0,
      "gap": 0.2,
      "coupling_angle_coverage": 70.0,
      "length_x": 0.6,
      "length_y": 0.6
    }
  }
];
