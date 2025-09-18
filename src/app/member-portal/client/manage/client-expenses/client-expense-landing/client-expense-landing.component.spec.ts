import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientExpenseLandingComponent } from './client-expense-landing.component';

describe('ClientExpenseLandingComponent', () => {
  let component: ClientExpenseLandingComponent;
  let fixture: ComponentFixture<ClientExpenseLandingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ClientExpenseLandingComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ClientExpenseLandingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
