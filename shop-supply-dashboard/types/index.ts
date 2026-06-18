export interface Q1Series {
  label: string;
  data: number[];
}

export interface Q1Data {
  granularity: string;
  labels: string[];
  data: number[];
  series?: Q1Series[];
}

export interface Q2Dataset {
  label: string;
  data: number[];
}

export interface Q2Data {
  metric: string;
  labels: string[];
  datasets: Q2Dataset[];
}

export interface Q3Data {
  labels: string[];
  output: number[];
  consumption: number[];
}

export interface Q4Data {
  labels: string[];
  usage: number[];
}

export interface DashboardResponse {
  Year: number;
  Q1: Q1Data;
  Q2: Q2Data;
  Q3: Q3Data;
  Q4: Q4Data;
}

export type Granularity = 'monthly' | 'weekly' | 'daily' | 'shiftly';
