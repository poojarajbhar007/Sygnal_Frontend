import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientAlertsLandingComponent } from './client-alerts-landing.component';

describe('ClientAlertsLandingComponent', () => {
  let component: ClientAlertsLandingComponent;
  let fixture: ComponentFixture<ClientAlertsLandingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ClientAlertsLandingComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ClientAlertsLandingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
