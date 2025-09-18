import { Component, OnInit } from '@angular/core';
import { DashboardTypeEnum } from 'src/app/member-portal/landing/DashboardType/data/dashboard-type-enum';

@Component({
  selector: 'app-executive-dashboard',
  templateUrl: './executive-dashboard.component.html',
  styleUrls: ['./executive-dashboard.component.scss']
})
export class ExecutiveDashboardComponent implements OnInit {

  readonly dashboardTypeEnum = DashboardTypeEnum.Executive;

  constructor() { }

  ngOnInit(): void {
  }

}
