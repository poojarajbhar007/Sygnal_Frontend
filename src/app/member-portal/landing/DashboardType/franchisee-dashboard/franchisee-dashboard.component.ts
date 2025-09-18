import { Component, Input, OnInit } from '@angular/core';
import { DashboardTypeEnum } from 'src/app/member-portal/landing/DashboardType/data/dashboard-type-enum';

@Component({
  selector: 'app-franchisee-dashboard',
  templateUrl: './franchisee-dashboard.component.html',
  styleUrls: ['./franchisee-dashboard.component.scss']
})
export class FranchiseeDashboardComponent implements OnInit {

  @Input() subsidiary;
  readonly dashboardTypeEnum = DashboardTypeEnum.Franchisee;

  constructor() { }

  ngOnInit(): void { }

}
